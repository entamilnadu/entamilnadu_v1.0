import {NextRequest} from "next/server";
import {z} from "zod";
import {createClient} from "@/lib/supabase/server";
import {TOOL_CATALOG,type TamilTool} from "@/lib/tools/catalog";

const paramsSchema=z.object({
  q:z.string().trim().max(100).optional().default(""),
  category:z.string().trim().max(40).optional().default("all"),
  limit:z.coerce.number().int().min(1).max(120).optional().default(120),
});

export async function GET(request:NextRequest){
  const parsed=paramsSchema.safeParse({
    q:request.nextUrl.searchParams.get("q")??"",
    category:request.nextUrl.searchParams.get("category")??"all",
    limit:request.nextUrl.searchParams.get("limit")??"120",
  });
  if(!parsed.success)return Response.json({error:"Invalid tool search."},{status:400});
  const {q,category,limit}=parsed.data;
  const supabase=await createClient();

  if(supabase){
    let query=supabase.from("tamil_tools")
      .select("slug,category,title_ta,title_en,description,prompt,output_type")
      .order("category",{ascending:true})
      .order("title_ta",{ascending:true})
      .limit(limit);
    if(category!=="all")query=query.eq("category",category);
    const safeTerm=q.replace(/[^\p{L}\p{N}\s_-]/gu," ").replace(/\s+/g," ").trim();
    if(safeTerm){
      const pattern=`%${safeTerm}%`;
      query=query.or(`title_ta.ilike.${pattern},title_en.ilike.${pattern},description.ilike.${pattern}`);
    }
    const {data,error}=await query;
    if(error){
      console.error("Tool directory query failed:",error.message);
      return Response.json({error:"கருவிகளைப் பெற முடியவில்லை."},{status:500});
    }
    return Response.json({
      total:data?.length??0,
      tools:(data??[]).map(tool=>({
        slug:tool.slug,category:tool.category,titleTa:tool.title_ta,titleEn:tool.title_en,
        description:tool.description,prompt:tool.prompt,outputType:tool.output_type,
      })),
      source:"supabase",
    },{headers:{"Cache-Control":"public, s-maxage=60, stale-while-revalidate=300"}});
  }

  const local=TOOL_CATALOG.filter((tool:TamilTool)=>
    (category==="all"||tool.category===category)&&
    (!q||[tool.titleTa,tool.titleEn,tool.description,tool.category].some(value=>value.toLocaleLowerCase().includes(q.toLocaleLowerCase())))
  );
  return Response.json({total:local.length,tools:local.slice(0,limit),source:"local"});
}
