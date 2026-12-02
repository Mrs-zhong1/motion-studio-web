// Optional R18 AI chapter asset pack. Fail closed in AI-only production mode.
// Expected stage9/ai-assets/manifest.json with 39 unique entries and local files.
import {readFile} from 'node:fs/promises';
import {resolve,join} from 'node:path';
import {createHash} from 'node:crypto';
const IDS=['editorial','product-3d','cinematic','architecture','agency','fashion','gallery','saas'];
const COUNTS=Object.fromEntries(IDS.map(id=>[id,id==='editorial'?4:5]));
export async function loadAIChapterAssets(root,{required=false,includeR53Review=false}={}){
  const directory=resolve(root,'ai-assets');
  let raw;
  try {raw=await readFile(join(directory,'manifest.json'),'utf8')}
  catch(e){if(!required&&e.code==='ENOENT')return null;throw new Error('AI media manifest unavailable: '+e.message)}
  let manifest;
  try{manifest=JSON.parse(raw)}catch(e){throw Error('AI media manifest is invalid JSON')}
  const rows=manifest.assets;
  if(!Array.isArray(rows)||rows.length!==39)throw Error('AI media pack must contain exactly 39 chapters');
  const bundles=Object.fromEntries(IDS.map(id=>[id,Array(COUNTS[id]).fill(null)]));
  const names=new Set();
  for(const row of rows){
    const {template,chapter,file,sha256,source,commercialUseTermsChecked}=row;
    if(!IDS.includes(template)||!Number.isInteger(chapter)||chapter<1||chapter>COUNTS[template])
      throw Error('Unexpected template/chapter in AI asset pack');
    if(source!=='AI_GENERATED'||commercialUseTermsChecked!==true)
      throw Error('AI media origin/usage evidence missing: '+template+' '+chapter);
    if(!/^[a-z0-9-]+\.(jpg|jpeg|png|webp)$/i.test(file)||names.has(file))
      throw Error('Unsafe or duplicate AI media file name: '+file);
    names.add(file);
    if(bundles[template][chapter-1])throw Error('Duplicate AI media chapter');
    const bytes=await readFile(join(directory,file));
    const digest=createHash('sha256').update(bytes).digest('hex');
    if(digest!==sha256||bytes.length<1000||bytes.length>5_000_000)
      throw Error('AI media content hash or size invalid: '+file);
    const ext=file.split('.').pop().toLowerCase();
    const mime=ext==='png'?'image/png':ext==='webp'?'image/webp':'image/jpeg';
    bundles[template][chapter-1]={media:'data:'+mime+';base64,'+bytes.toString('base64'),
      source:'ai-generated://'+template+'/'+chapter+'/'+sha256.slice(0,16)};
  }
  if(IDS.some(id=>bundles[id].some(row=>!row)))throw Error('AI media chapters incomplete');
  const audit=Object.fromEntries(IDS.map(id=>[id,{
    bundledPhotos:COUNTS[id],fallbackChapters:0,total:COUNTS[id],origin:'AI_GENERATED'
  }]));
  if(includeR53Review){
    const registerPath=resolve(root,'..','release','R53_PRODUCTION_ASSET_REGISTER.json');
    let register;
    try{register=JSON.parse(await readFile(registerPath,'utf8'))}
    catch(error){throw new Error('R53 review register unavailable or invalid: '+error.message)}
    const candidates=register.assets;
    if(!Array.isArray(candidates)||candidates.length!==33)
      throw new Error('R53 review mode requires exactly 33 registered original assets');
    const seen=new Set();
    for(const row of candidates){
      const {slotId,template,chapter,file,sha256}=row;
      if(!IDS.includes(template)||!Number.isInteger(chapter)||chapter<1||chapter>COUNTS[template]||
         !/^[a-z0-9-]+\.(png|svg)$/i.test(file||'')||file.includes('/')||file.includes(String.fromCharCode(92))||
         row.mediaClass!=='procedural'||row.sourceType!=='procedural-original-generative-art'||
         row.humanVisualApproval!==false||row.productionEligible!==false||
         row.reviewStatus!=='GENERATED_REVIEW_REQUIRED'||!/^[a-f0-9]{64}$/.test(sha256||''))
        throw new Error('R53 review metadata invalid or not explicitly unapproved: '+(slotId||file||'unknown'));
      if(seen.has(slotId)||bundles[template][chapter-1]?.reviewSlotId)
        throw new Error('R53 review slot duplicated: '+slotId);
      const bytes=await readFile(join(directory,file));
      const digest=createHash('sha256').update(bytes).digest('hex');
      if(digest!==sha256||bytes.length<1000||bytes.length>10_000_000)
        throw new Error('R53 review asset SHA/size mismatch: '+file);
      const ext=file.split('.').pop().toLowerCase();
      if((template==='saas'&&ext!=='svg')||(template!=='saas'&&ext!=='png'))
        throw new Error('R53 review asset format does not match template: '+slotId);
      const mime=ext==='svg'?'image/svg+xml':'image/png';
      bundles[template][chapter-1]={
        media:'data:'+mime+';base64,'+bytes.toString('base64'),
        source:'r53-review-only://'+template+'/'+chapter+'/'+digest,
        reviewSlotId:slotId,sha256:digest
      };
      seen.add(slotId);
    }
    if(seen.size!==33)throw new Error('R53 review overlay incomplete: '+seen.size+'/33');
    audit.agency.r53ReviewOverlay={enabled:true,expected:33,overlaid:seen.size,
      humanVisualApproval:false,productionEligible:false,reviewOnly:true};
  }else{
    audit.agency.r53ReviewOverlay={enabled:false,expected:33,overlaid:0,
      humanVisualApproval:false,productionEligible:false,reviewOnly:true};
  }
  return {data:bundles,audit};
}
