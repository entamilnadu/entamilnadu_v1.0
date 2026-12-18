-- Runs after the real storefront migration has been applied twice.
DO $$
DECLARE v_owner_org uuid; v_outsider_org uuid;
BEGIN
  SELECT organization_id INTO v_owner_org FROM public.organization_members WHERE user_id='10000000-0000-4000-8000-000000000001' AND role='owner';
  SELECT organization_id INTO v_outsider_org FROM public.organization_members WHERE user_id='20000000-0000-4000-8000-000000000001' AND role='owner';
  IF v_owner_org IS NULL OR v_outsider_org IS NULL OR v_owner_org=v_outsider_org THEN RAISE EXCEPTION 'Existing-user workspace backfill/isolation failed'; END IF;
  DELETE FROM public.organization_members WHERE user_id IN ('10000000-0000-4000-8000-000000000002','10000000-0000-4000-8000-000000000003');
  DELETE FROM public.organizations WHERE created_by IN ('10000000-0000-4000-8000-000000000002','10000000-0000-4000-8000-000000000003');
  INSERT INTO public.organization_members(organization_id,user_id,role) VALUES
   (v_owner_org,'10000000-0000-4000-8000-000000000002','manager'),
   (v_owner_org,'10000000-0000-4000-8000-000000000003','member');
  INSERT INTO public.storefront_profiles(organization_id,slug,display_name,is_published) VALUES(v_owner_org,'owner-shop','Owner Shop',true);
  INSERT INTO public.storefront_items(organization_id,name,price_paise) VALUES(v_owner_org,'Tamil book',12500);
END $$;
SET ROLE anon;
DO $$ BEGIN
 IF (SELECT count(*) FROM public.storefront_profiles WHERE slug='owner-shop')<>1 THEN RAISE EXCEPTION 'Anonymous published storefront read failed'; END IF;
 IF (SELECT count(*) FROM public.storefront_items)<>1 THEN RAISE EXCEPTION 'Anonymous active catalog read failed'; END IF;
END $$;
RESET ROLE;
SET ROLE authenticated;
SET request.jwt.claim.sub='10000000-0000-4000-8000-000000000002';
DO $$ DECLARE v_org uuid; BEGIN
 IF (SELECT count(*) FROM public.organizations)<>1 THEN RAISE EXCEPTION 'Tenant RLS leaked organization rows'; END IF;
 IF (SELECT count(*) FROM public.storefront_items)<>1 THEN RAISE EXCEPTION 'Tenant manager cannot read own catalog'; END IF;
 UPDATE public.storefront_items SET description='Manager update' WHERE name='Tamil book';
 SELECT organization_id INTO v_org FROM public.organization_members WHERE user_id=auth.uid();
 BEGIN PERFORM public.manage_organization_member(v_org,auth.uid(),'set_role','admin'); RAISE EXCEPTION 'Non-owner membership administration unexpectedly allowed'; EXCEPTION WHEN raise_exception THEN IF SQLERRM NOT LIKE 'Only an organization owner%' THEN RAISE; END IF; END;
END $$;
RESET ROLE; RESET request.jwt.claim.sub;
SET ROLE authenticated;
SET request.jwt.claim.sub='10000000-0000-4000-8000-000000000003';
DO $$ BEGIN
 IF (SELECT count(*) FROM public.organizations)<>1 THEN RAISE EXCEPTION 'Member tenant RLS leaked organization rows'; END IF;
 BEGIN INSERT INTO public.storefront_items(organization_id,name,price_paise) SELECT organization_id,'Forbidden item',100 FROM public.organization_members WHERE user_id=auth.uid(); RAISE EXCEPTION 'Member catalog write unexpectedly allowed'; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
END $$;
RESET ROLE; RESET request.jwt.claim.sub;
SET ROLE authenticated;
SET request.jwt.claim.sub='20000000-0000-4000-8000-000000000001';
DO $$ BEGIN
 IF (SELECT count(*) FROM public.organizations)<>1 THEN RAISE EXCEPTION 'Cross-tenant organization isolation failed'; END IF;
 IF (SELECT count(*) FROM public.storefront_profiles)<>1 THEN RAISE EXCEPTION 'Published public storefront projection should be visible'; END IF;
 IF (SELECT count(*) FROM public.storefront_items)<>1 THEN RAISE EXCEPTION 'Active public catalog projection should be visible'; END IF;
END $$;
RESET ROLE; RESET request.jwt.claim.sub;
SET ROLE service_role;
SELECT order_id FROM public.create_storefront_order('owner-shop','Buyer Name','buyer@example.test',jsonb_build_array(jsonb_build_object('itemId',(SELECT id::text FROM public.storefront_items WHERE name='Tamil book'),'quantity',2)));
RESET ROLE;
DO $$ DECLARE v_order uuid; BEGIN
 SELECT id INTO v_order FROM public.storefront_orders WHERE buyer_contact='buyer@example.test';
 IF v_order IS NULL THEN RAISE EXCEPTION 'Service-role order RPC did not create an order'; END IF;
 IF NOT EXISTS(SELECT 1 FROM public.storefront_orders WHERE id=v_order AND subtotal_paise=25000 AND payment_status='unpaid') THEN RAISE EXCEPTION 'Order total/payment default invariant failed'; END IF;
 IF NOT EXISTS(SELECT 1 FROM public.storefront_order_items WHERE order_id=v_order AND item_name='Tamil book' AND unit_price_paise=12500 AND line_total_paise=25000 AND quantity=2) THEN RAISE EXCEPTION 'Order item snapshot missing'; END IF;
 UPDATE public.storefront_items SET price_paise=20000 WHERE name='Tamil book';
 IF NOT EXISTS(SELECT 1 FROM public.storefront_order_items WHERE order_id=v_order AND unit_price_paise=12500 AND line_total_paise=25000) THEN RAISE EXCEPTION 'Order snapshot changed with catalog'; END IF;
END $$;
SET ROLE authenticated;
SET request.jwt.claim.sub='10000000-0000-4000-8000-000000000002';
DO $$ BEGIN
 BEGIN UPDATE public.storefront_orders SET order_status='fulfilled',updated_at=now() WHERE buyer_contact='buyer@example.test'; RAISE EXCEPTION 'Direct status jump unexpectedly succeeded'; EXCEPTION WHEN check_violation THEN IF SQLERRM NOT LIKE 'Invalid storefront order status transition.%' THEN RAISE; END IF; END;
 BEGIN UPDATE public.storefront_orders SET payment_status='paid' WHERE buyer_contact='buyer@example.test'; RAISE EXCEPTION 'Direct payment status mutation unexpectedly succeeded'; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
END $$;
UPDATE public.storefront_orders SET order_status='accepted',updated_at=now() WHERE buyer_contact='buyer@example.test';
UPDATE public.storefront_orders SET order_status='fulfilled',updated_at=now() WHERE buyer_contact='buyer@example.test';
DO $$ BEGIN
 BEGIN UPDATE public.storefront_orders SET order_status='cancelled',updated_at=now() WHERE buyer_contact='buyer@example.test'; RAISE EXCEPTION 'Terminal status transition unexpectedly succeeded'; EXCEPTION WHEN check_violation THEN IF SQLERRM NOT LIKE 'Invalid storefront order status transition.%' THEN RAISE; END IF; END;
END $$;
RESET ROLE; RESET request.jwt.claim.sub;
DO $$ DECLARE v_order uuid; BEGIN
 SELECT id INTO v_order FROM public.storefront_orders WHERE buyer_contact='buyer@example.test';
 IF NOT EXISTS(SELECT 1 FROM public.storefront_orders WHERE id=v_order AND order_status='fulfilled' AND payment_status='unpaid') THEN RAISE EXCEPTION 'Order status/payment separation failed'; END IF;
 IF (SELECT count(*) FROM public.storefront_order_events WHERE order_id=v_order)<>3 THEN RAISE EXCEPTION 'Invalid direct transition emitted an order event'; END IF;
END $$;
SET ROLE authenticated;
SET request.jwt.claim.sub='20000000-0000-4000-8000-000000000001';
DO $$ BEGIN
 IF (SELECT count(*) FROM public.organizations)<>1 THEN RAISE EXCEPTION 'Outsider can see another tenant organization'; END IF;
 IF (SELECT count(*) FROM public.storefront_profiles)<>1 THEN RAISE EXCEPTION 'Published public storefront projection is unavailable'; END IF;
 IF (SELECT count(*) FROM public.storefront_items)<>1 THEN RAISE EXCEPTION 'Published public catalog projection is unavailable'; END IF;
 IF (SELECT count(*) FROM public.storefront_orders)<>0 THEN RAISE EXCEPTION 'Cross-tenant buyer order leaked'; END IF;
 IF (SELECT count(*) FROM public.storefront_order_items)<>0 THEN RAISE EXCEPTION 'Cross-tenant order item leaked'; END IF;
 IF (SELECT count(*) FROM public.storefront_order_events)<>0 THEN RAISE EXCEPTION 'Cross-tenant order event leaked'; END IF;
END $$;
RESET ROLE; RESET request.jwt.claim.sub;
