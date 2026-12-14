import {readApprovedModels,sameApprovedArtifact,type ApprovedModel} from "./approved-catalogue";

/** A fail-closed, abortable, per-mounted-account snapshot of the centrally approved catalogue.
 * Cached model bytes are never authority for executing a revoked model.
 */
export class ApprovedCatalogueLease {
 private generation=0;
 private currentModels:ApprovedModel[]=[];
 private pending:AbortController|null=null;
 snapshot():ApprovedModel[]{return [...this.currentModels];}
 contains(model:ApprovedModel):boolean{return this.currentModels.some(x=>sameApprovedArtifact(x,model));}
 clear():void{
  this.generation++;
  this.pending?.abort();
  this.pending=null;
  this.currentModels=[];
 }
 async refresh(load:(signal:AbortSignal)=>Promise<unknown>):Promise<{models:ApprovedModel[];revoked:ApprovedModel[]}>{
  const seq=++this.generation;
  this.pending?.abort();
  const controller=new AbortController();
  this.pending=controller;
  try{
   const models=readApprovedModels(await load(controller.signal));
   if(controller.signal.aborted||seq!==this.generation)throw Error("Catalogue refresh superseded");
   const revoked=this.currentModels.filter(old=>!models.some(x=>sameApprovedArtifact(x,old)));
   this.currentModels=models;
   return {models:[...models],revoked};
  }catch(error){
   // A failed current network/auth validation revokes all cached authority.
   if(seq===this.generation)this.currentModels=[];
   throw error;
  }finally{
   if(this.pending===controller)this.pending=null;
  }
 }
}
