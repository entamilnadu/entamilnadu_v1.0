import {TOOL_CATALOG,TOOL_CATEGORIES} from "../lib/tools/catalog";

const errors:string[]=[];
const slugs=new Set(TOOL_CATALOG.map(tool=>tool.slug));
if(TOOL_CATALOG.length!==540)errors.push(`Expected 540 tools, found ${TOOL_CATALOG.length}.`);
if(slugs.size!==TOOL_CATALOG.length)errors.push("Tool slugs must be unique.");
for(const category of TOOL_CATEGORIES){
  const items=TOOL_CATALOG.filter(tool=>tool.category===category.id);
  if(items.length!==category.count)errors.push(`${category.id}: expected ${category.count} tools, found ${items.length}.`);
}
for(const tool of TOOL_CATALOG){
  if(!tool.slug||!tool.titleTa.trim()||!tool.titleEn.trim()||!tool.prompt.trim())errors.push(`Incomplete tool entry: ${tool.slug||"(missing slug)"}.`);
  if(!TOOL_CATEGORIES.some(category=>category.id===tool.category))errors.push(`Unknown category on ${tool.slug}: ${tool.category}.`);
}
if(errors.length){
  console.error("Tool catalog validation failed:");
  for(const error of errors)console.error(`- ${error}`);
  process.exitCode=1;
}else{
  console.log(`Tool catalog valid: ${TOOL_CATALOG.length} tools across ${TOOL_CATEGORIES.length} categories.`);
}
