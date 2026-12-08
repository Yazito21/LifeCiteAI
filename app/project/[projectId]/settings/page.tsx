"use client";
import { useEffect,useState } from "react";
import { Check,Download,Eye,EyeOff,Plus,Save,Trash2,Settings2,Upload,Image as ImageIcon,X,LogOut,Mail,UserRound,MapPin } from "lucide-react";
import { useParams, useRouter } from "next/navigation";
import type { UserRole } from "@/components/project-shell";
import { supabase } from "@/lib/supabase";
import { countryOptions,trackingLocationLabel } from "@/lib/tracking-locations";
import { usePlatformTheme } from "@/components/language-provider";
import { normaliseWebsite } from "@/lib/company-registry";
import { providers,modelOptions,defaultModels } from "@/lib/llm-providers";

export default function SettingsPage(){
 const {theme,setTheme}=usePlatformTheme();
 const {projectId}=useParams<{projectId:string}>();const router=useRouter();const [role,setRole]=useState<UserRole>("viewer"),[company,setCompany]=useState({company_name:"",company_description:"",company_domains:"",company_terms:"",company_logo_url:""}),[trackingLocations,setTrackingLocations]=useState<string[]>(["MY"]),[categories,setCategories]=useState<string[]>([]),[newCategory,setNewCategory]=useState(""),[llms,setLlms]=useState<Record<string,{enabled:boolean;last4:string|null;key_updated_at:string|null;model_id:string}>>({}),[keys,setKeys]=useState<Record<string,string>>({}),[show,setShow]=useState<Record<string,boolean>>({}),[password,setPassword]=useState(""),[confirmPassword,setConfirmPassword]=useState(""),[accountName,setAccountName]=useState(""),[accountEmail,setAccountEmail]=useState(""),[accountSaving,setAccountSaving]=useState(false),[accountMessage,setAccountMessage]=useState(""),[accountError,setAccountError]=useState(""),[loggingOut,setLoggingOut]=useState(false),[logoutError,setLogoutError]=useState(""),[preferences,setPreferences]=useState({theme:"light",text_size:100,scale:100}),[message,setMessage]=useState(""),[error,setError]=useState(""),[busy,setBusy]=useState(false),[logoUploading,setLogoUploading]=useState(false),[logoPreviewError,setLogoPreviewError]=useState(""),[savedCategories,setSavedCategories]=useState<string[]>([]),[deleteDialogOpen,setDeleteDialogOpen]=useState(false),[deleteConfirmation,setDeleteConfirmation]=useState(""),[deleteBusy,setDeleteBusy]=useState(false),[deleteError,setDeleteError]=useState(""),[providerBusy,setProviderBusy]=useState<Record<string,string>>({});
 async function load(){const {data:{user}}=await supabase.auth.getUser();if(!user)return;const [{data:p},{data:profile},{data:m},{data:configResponse,error:configsError}]=await Promise.all([supabase.from("projects").select("company_name,company_description,company_domains,company_terms,company_logo_url,categories,tracking_market,tracking_locations").eq("id",projectId).single(),supabase.from("profiles").select("*").eq("id",user.id).single(),supabase.from("project_members").select("role").eq("project_id",projectId).eq("user_id",user.id).maybeSingle(),supabase.functions.invoke("llm-key-management",{body:{action:"status",project_id:projectId,provider:"chatgpt"}}) ]);const configs=configResponse?.configs||[];if(configsError){console.error("LLM_CONFIG_LOAD_FAILED",configsError.message);setError("Unable to load AI provider settings: "+configsError.message);}setRole(profile?.role==="superadmin"?"superadmin":m?.role??profile?.role??"viewer");setAccountEmail(user.email||"");setAccountName(profile?.display_name||profile?.full_name||user.user_metadata?.display_name||user.user_metadata?.full_name||"");if(p){setCompany({company_name:p.company_name,company_description:p.company_description||"",company_domains:(p.company_domains||[]).join("\n"),company_terms:(p.company_terms||[]).join("\n"),company_logo_url:p.company_logo_url||""});setCategories(p.categories||[]);setSavedCategories(p.categories||[]);setTrackingLocations([Array.isArray(p.tracking_locations)&&p.tracking_locations.includes("GLOBAL")?"GLOBAL":Array.isArray(p.tracking_locations)?p.tracking_locations.find((v:string)=>/^[A-Z]{2}$/.test(v))||p.tracking_market||"MY":p.tracking_market||"MY"])}const map:Record<string,{enabled:boolean;last4:string|null;key_updated_at:string|null;model_id:string}>={};for(const c of configs??[])map[c.provider]={enabled:c.enabled,last4:c.api_key_last4,key_updated_at:c.key_updated_at,model_id:c.model_id||defaultModels[c.provider]||""};setLlms(map);}
 useEffect(()=>{load()},[projectId]);
 const canEdit=role==="admin"||role==="superadmin";
 useEffect(()=>{supabase.auth.getUser().then(async({data:{user}})=>{if(!user)return;const {data}=await supabase.from("profiles").select("ui_preferences").eq("id",user.id).single();if(data?.ui_preferences){const storedTheme=window.localStorage.getItem("lifewood-platform-theme");const preferredTheme=storedTheme==="light"||storedTheme==="dark"?storedTheme:data.ui_preferences.theme;setPreferences(prev=>({...prev,...data.ui_preferences,theme:preferredTheme==="light"||preferredTheme==="dark"?preferredTheme:prev.theme}));if(preferredTheme==="light"||preferredTheme==="dark")setTheme(preferredTheme);}})},[]);
 useEffect(()=>{document.documentElement.style.fontSize=preferences.text_size+"%";document.body.style.zoom=String(preferences.scale/100)},[preferences.text_size,preferences.scale]);
 useEffect(()=>{setPreferences(prev=>prev.theme===theme?prev:{...prev,theme})},[theme]);
 async function saveProjectDetails(){setBusy(true);setMessage("");setError("");const {error}=await supabase.from("projects").update({company_name:company.company_name.trim(),company_description:company.company_description.trim()||null}).eq("id",projectId);if(error)setError(error.message);else setMessage("Project details saved.");setBusy(false)}
 async function saveTrackingMarket(){if(trackingLocations.length!==1){setError("Select one country or Global.");return;}setBusy(true);setMessage("");setError("");const legacyMarket=trackingLocations[0];const {error}=await supabase.from("projects").update({tracking_locations:trackingLocations,tracking_market:legacyMarket}).eq("id",projectId);if(error)setError(error.message);else setMessage("Tracking location saved. Future runs will use "+trackingLocationLabel(trackingLocations[0])+".");setBusy(false)}
 async function saveCompany(){
  if(!categories.length){setError("Keep at least one tracking category.");return;}
  const removed=savedCategories.filter(category=>!categories.includes(category));
  if(removed.length&&!window.confirm("Remove these categories: "+removed.join(", ")+"? Everything set up under them for comparison is removed too."))return;
  setBusy(true);setMessage("");setError("");
  const domains=[...new Set(company.company_domains.split(String.fromCharCode(10)).map(x=>normaliseWebsite(x)).filter(Boolean))];
  const terms=company.company_terms.split(String.fromCharCode(10)).map(x=>x.trim()).filter(Boolean);
  const {error}=await supabase.rpc("save_visibility_config",{p_project_id:projectId,p_domains:domains,p_terms:terms,p_categories:categories});
  if(error){setError(error.message);setBusy(false);return}
  setSavedCategories(categories);setMessage("Visibility configuration saved.");setBusy(false);
 }
 async function saveBranding(){setBusy(true);setMessage("");setError("");const {error}=await supabase.from("projects").update({company_logo_url:company.company_logo_url||null}).eq("id",projectId);if(error)setError(error.message);else setMessage("Branding saved.");setBusy(false)}
 const allowedLogoTypes=["image/png","image/jpeg","image/webp","image/gif","image/svg+xml","image/avif"];
 async function uploadLogo(file?:File){
  if(!file)return;
  setMessage("");setError("");setLogoPreviewError("");
  if(!canEdit){setError("Only project Admins and Superadmins can upload a logo.");return;}
  if(!allowedLogoTypes.includes(file.type)){setError("Unsupported image format. Use PNG, JPEG, WebP, GIF, SVG or AVIF.");return;}
  if(file.size>5*1024*1024){setError("Logo file must be 5 MB or smaller.");return;}
  const extensionByType:Record<string,string>={"image/png":"png","image/jpeg":"jpg","image/webp":"webp","image/gif":"gif","image/svg+xml":"svg","image/avif":"avif"};
  const path=projectId+"/logo."+extensionByType[file.type];
  setLogoUploading(true);
  const {error:uploadError}=await supabase.storage.from("project-brand-logos").upload(path,file,{upsert:true,contentType:file.type,cacheControl:"31536000"});
  if(uploadError){setError("Logo upload failed: "+uploadError.message);setLogoUploading(false);return;}
  const {data}=supabase.storage.from("project-brand-logos").getPublicUrl(path);
  const url=data.publicUrl+(data.publicUrl.includes("?")?"&":"?")+"v="+Date.now();
  const {error:updateError}=await supabase.from("projects").update({company_logo_url:url}).eq("id",projectId);
  if(updateError){setError("The file uploaded, but the project logo could not be saved: "+updateError.message);setLogoUploading(false);return;}
  setCompany(v=>({...v,company_logo_url:url}));setMessage("Company logo uploaded and saved.");setLogoUploading(false);
 }
 async function removeLogo(){
  if(!canEdit||!company.company_logo_url)return;
  setBusy(true);setMessage("");setError("");
  const match=company.company_logo_url.split("?")[0].toLowerCase().match(/\.(png|jpe?g|webp|gif|svg|avif)$/);
  const path=projectId+"/logo."+(match?.[1]||"png");
  const {error:storageError}=await supabase.storage.from("project-brand-logos").remove([path]);
  if(storageError){setError("Unable to remove the previous logo file: "+storageError.message);setBusy(false);return;}
  const {error:updateError}=await supabase.from("projects").update({company_logo_url:null}).eq("id",projectId);
  if(updateError){setError(updateError.message);setBusy(false);return;}
  setCompany(v=>({...v,company_logo_url:""}));setMessage("Company logo removed.");setBusy(false);
 }
 async function functionErrorMessage(error:any){
  if(error?.context instanceof Response){try{const body=await error.context.clone().json();if(body?.message)return body.message;if(body?.error){const messages:Record<string,string>={PROJECT_DELETE_NOT_AUTHORIZED:"You do not have permission to delete this project.",PROJECT_NOT_FOUND:"This project could not be found. It may already have been deleted.",PROJECT_NAME_CONFIRMATION_MISMATCH:"The company name does not match. Check the spelling and try again.",COMPANY_NAME_CONFIRMATION_REQUIRED:"Enter the company name to confirm deletion.",PROJECT_STORAGE_CLEANUP_FAILED:"Project files could not all be removed. The project database records were not deleted."};return messages[body.error]||body.error;}}catch{}}
  return error?.message||"Failed to contact the Edge Function.";
 }
 async function saveModel(provider:string,model_id:string){setProviderBusy(v=>({...v,[provider]:"model"}));setMessage("");setError("");const {data,error}=await supabase.functions.invoke("llm-key-management",{body:{action:"set_model",project_id:projectId,provider,model_id}});if(error){setError(await functionErrorMessage(error));}else if(data?.model_id!==model_id){setError("The server did not confirm the selected model. Please try again.");}else{setLlms(prev=>({...prev,[provider]:{enabled:prev[provider]?.enabled??false,last4:prev[provider]?.last4??null,key_updated_at:prev[provider]?.key_updated_at??null,model_id}}));const label=providers.find(([id])=>id===provider)?.[1]||provider;const modelLabel=modelOptions[provider]?.find(o=>o.value===model_id)?.label||model_id;setMessage(label+" model saved as "+modelLabel+".");}setProviderBusy(v=>({...v,[provider]:""}))}
 async function saveKey(provider:string){const key=keys[provider]?.trim();if(!key)return;setProviderBusy(v=>({...v,[provider]:"key"}));setMessage("");setError("");const {data,error}=await supabase.functions.invoke("llm-key-management",{body:{action:"set",project_id:projectId,provider,api_key:key}});if(error){setError(await functionErrorMessage(error));}else if(!data?.last4){setError("The server did not confirm that the API key was saved.");}else{setLlms(prev=>({...prev,[provider]:{enabled:true,last4:data.last4,key_updated_at:new Date().toISOString(),model_id:prev[provider]?.model_id||defaultModels[provider]}}));setKeys(v=>({...v,[provider]:""}));const label=providers.find(([id])=>id===provider)?.[1]||provider;setMessage(label+" API key saved successfully. Key ending in "+data.last4+".");}setProviderBusy(v=>({...v,[provider]:""}))}
 async function removeKey(provider:string){if(!confirm("Remove this API key configuration?"))return;setProviderBusy(v=>({...v,[provider]:"remove"}));setMessage("");setError("");const {error}=await supabase.functions.invoke("llm-key-management",{body:{action:"remove",project_id:projectId,provider}});if(error)setError(await functionErrorMessage(error));else{const label=providers.find(([id])=>id===provider)?.[1]||provider;setMessage(label+" API key removed.");await load()}setProviderBusy(v=>({...v,[provider]:""}))}
 async function savePreferences(){setBusy(true);setMessage("");setError("");const {data:{user}}=await supabase.auth.getUser();if(!user){setError("Please sign in again to save your preferences.");setBusy(false);return;}const {error}=await supabase.rpc("save_my_ui_preferences",{p_preferences:preferences});if(error)setError(error.message);else setMessage("Platform preferences saved.");setBusy(false);}
 async function saveAccount(){setAccountSaving(true);setAccountError("");setAccountMessage("");const {data:{user},error:userError}=await supabase.auth.getUser();if(userError||!user){setAccountError(userError?.message||"Unable to load your account.");setAccountSaving(false);return;}const name=accountName.trim(),email=accountEmail.trim().toLowerCase();if(!name){setAccountError("Name is required.");setAccountSaving(false);return;}if(!email.includes("@")){setAccountError("Enter a valid email address.");setAccountSaving(false);return;}if(password&&password.length<8){setAccountError("Password must be at least 8 characters.");setAccountSaving(false);return;}if(password&&password!==confirmPassword){setAccountError("Passwords do not match.");setAccountSaving(false);return;}const emailChanged=email!==(user.email||"").toLowerCase();const authUpdate:{email?:string;password?:string;data:Record<string,string>}={data:{display_name:name,full_name:name}};if(emailChanged)authUpdate.email=email;if(password)authUpdate.password=password;const {error:authError}=await supabase.auth.updateUser(authUpdate);if(authError){setAccountError(authError.message);setAccountSaving(false);return;}const {error:profileError}=await supabase.from("profiles").upsert({id:user.id,display_name:name,full_name:name},{onConflict:"id"});if(profileError){setAccountError(profileError.message);setAccountSaving(false);return;}setPassword("");setConfirmPassword("");setAccountMessage(emailChanged?"Account details saved. Check your email to confirm the new email address.":"Account details saved.");setAccountSaving(false);}
 async function permanentlyDeleteProject(){
  setDeleteError("");
  if(deleteConfirmation.trim()!==company.company_name.trim()){setDeleteError("The company name does not match. Check the spelling and try again.");return;}
  setDeleteBusy(true);
  const {data,error:invokeError}=await supabase.functions.invoke("delete-project",{body:{project_id:projectId,confirmed_company_name:deleteConfirmation.trim()}});
  if(invokeError){setDeleteError(await functionErrorMessage(invokeError));setDeleteBusy(false);return;}
  if(!data?.deleted){setDeleteError("The project could not be deleted. Please try again.");setDeleteBusy(false);return;}
  setDeleteDialogOpen(false);
  router.replace("/home");
 } 
 async function logOut(){setLoggingOut(true);setLogoutError("");const {error}=await supabase.auth.signOut();if(error){setLogoutError(error.message);setLoggingOut(false);return;}router.push("/login");}
 return (
  <>
    <div className="ops-page">
      <header className="page-heading">
        <p className="page-eyebrow">System</p>
        <h1 className="page-title mt-1">Settings</h1>
        <p className="page-description mt-2">Manage the project’s company details, tracking categories, location and AI answer engine connections. You can also customise the platform’s appearance and update your account details. Save your changes in the relevant section after making an update.</p>
      </header>

      <div className="mt-8 space-y-8 pb-8">
        {message && (
          <div className="flex items-center gap-2 rounded-xl border platform-notice-success px-4 py-3 text-sm">
            <Check size={16}/>{message}
          </div>
        )}
        {error && (
          <div className="rounded-xl border platform-notice-error px-4 py-3 text-sm">
            {error}
          </div>
        )}

        <section>
          <div className="mb-4 flex items-end gap-3 border-b border-[var(--line)] pb-3">
            <div className="platform-icon"><Settings2 size={17}/></div>
            <div><h2 className="text-xl font-semibold">Project Settings</h2><p className="mt-1 text-sm text-[var(--muted-foreground)]">Company information and branding for this project.</p></div>
          </div>
          <div className="platform-card overflow-hidden">
            <div className="platform-card-header"><div className="flex items-start gap-3"><div className="platform-icon"><Settings2 size={17}/></div><div><h3 className="text-lg font-semibold">Project Details &amp; Branding</h3><p className="mt-1 text-sm text-[var(--muted-foreground)]">Manage the company information and branding used throughout this project.</p></div></div></div>
            <div className="p-5 sm:p-6">
              <div className="grid items-stretch gap-6 lg:grid-cols-2">
                <div className="flex flex-col gap-5">
                <label className="block text-sm font-semibold">Company Name<input disabled={!canEdit} value={company.company_name} onChange={e=>setCompany({...company,company_name:e.target.value})} className="mt-2 w-full platform-input disabled:bg-[var(--paper)]"/></label>
                  <div className="rounded-2xl border border-[var(--line)] bg-[var(--soft)] p-4 sm:p-5">
                  <div className="flex items-start justify-between gap-3"><div><h3 className="text-sm font-semibold">Company Logo</h3><p className="mt-1 text-xs text-[var(--muted-foreground)]">The company logo is displayed throughout this project.</p></div><ImageIcon size={18} className="shrink-0 text-[var(--green)]"/></div>
                  <div className="mt-4 flex min-h-[160px] flex-col items-center justify-center rounded-xl border border-dashed border-[var(--green)] bg-[var(--paper)] p-5 text-center">
                    {company.company_logo_url?<img src={company.company_logo_url} alt="Company logo preview" onError={()=>setLogoPreviewError("The saved logo preview could not be loaded.")} onLoad={()=>setLogoPreviewError("")} className="max-h-20 max-w-full object-contain"/>:<Upload size={24} className="text-[var(--muted-foreground)]"/>}
                    <p className="mt-2 text-sm font-medium">{company.company_logo_url?"Logo uploaded":"Upload Logo"}</p>
                    <p className="mt-1 text-[10px] text-[var(--muted-foreground)]">PNG, JPG, WEBP, GIF, SVG or AVIF · Max 5 MB</p>
                    {logoPreviewError&&<p className="mt-2 text-xs text-red-600">{logoPreviewError}</p>}
                    {canEdit&&<label className="mt-3 inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[var(--line)] bg-[var(--paper)] px-3 py-2 text-xs font-semibold hover:bg-[var(--soft)]"><Upload size={14}/>{logoUploading?"Uploading…":company.company_logo_url?"Replace Logo":"Choose Logo"}<input type="file" accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml,image/avif" disabled={logoUploading||busy} onChange={e=>{const file=e.target.files?.[0];void uploadLogo(file);e.currentTarget.value="";}} className="sr-only"/></label>}
                  </div>
                  <div className="mt-3 flex flex-wrap items-center gap-2">{canEdit&&<button disabled={busy||logoUploading} onClick={()=>void saveBranding()} className="inline-flex items-center gap-2 platform-btn platform-btn-primary disabled:opacity-50"><Check size={15}/>Save Branding</button>}{canEdit&&company.company_logo_url&&<button disabled={busy||logoUploading} onClick={()=>void removeLogo()} className="inline-flex items-center gap-2 rounded-xl border border-red-200 px-3 py-2 text-xs font-semibold text-red-700 disabled:opacity-50"><X size={14}/>Remove Logo</button>}</div>
                </div>
  
                </div>
                <div className="flex flex-col">
                <label className="flex h-full flex-col text-sm font-semibold">
                  <span>Company Summary <span className="font-normal text-[var(--muted-foreground)]">(optional)</span></span>
                  <span className="mt-1 block text-xs font-normal text-[var(--muted-foreground)]">Enter a short description of the company and the services relevant to this project.</span>
                  <textarea disabled={!canEdit} value={company.company_description} onChange={e=>setCompany({...company,company_description:e.target.value})} className="mt-2 min-h-[12rem] w-full flex-1 resize-none platform-input disabled:bg-[var(--paper)]"/>
                </label>
                </div>
              </div>
              {canEdit&&<div className="mt-5 flex justify-end"><button disabled={busy} onClick={()=>void saveProjectDetails()} className="mt-5 inline-flex items-center gap-2 platform-btn platform-btn-primary disabled:opacity-50"><Check size={15}/>Save Project Details</button></div>}
            </div>
            <div className="border-t border-[var(--line)] p-5 sm:p-6">
              <div className="mb-4"><h3 className="text-sm font-semibold">AI Visibility Configuration</h3><p className="mt-1 text-xs text-[var(--muted-foreground)]">Manage the company websites, terms used to identify its mentions and the categories included in visibility tracking.</p></div>
              <div className="grid gap-5 lg:grid-cols-2">
                <label className="block text-sm font-semibold">Company domains <span className="font-normal text-[var(--muted-foreground)]">(one per line)</span><textarea disabled={!canEdit} rows={4} value={company.company_domains} onChange={e=>setCompany({...company,company_domains:e.target.value})} className="mt-2 w-full platform-input disabled:bg-[var(--paper)]"/></label>
                <label className="block text-sm font-semibold">Company mention terms <span className="font-normal text-[var(--muted-foreground)]">(one per line)</span><textarea disabled={!canEdit} rows={4} value={company.company_terms} onChange={e=>setCompany({...company,company_terms:e.target.value})} className="mt-2 w-full platform-input disabled:bg-[var(--paper)]"/></label>
              </div>
              <div className="mt-5"><div className="text-sm font-semibold">Tracking Categories</div><p className="mt-1 text-xs text-[var(--muted-foreground)]">Add or remove categories, then select Save Visibility Settings to apply your changes.</p><div className="mt-2 flex flex-wrap gap-2">{categories.map(t=><span key={t} className="inline-flex items-center gap-1 rounded-full bg-[var(--soft)] px-3 py-1.5 text-xs font-semibold text-[var(--green)]">{t}{canEdit&&<button aria-label={"Remove "+t} onClick={()=>setCategories(v=>v.filter(x=>x!==t))}>×</button>}</span>)}</div>{canEdit&&<div className="mt-3 flex gap-2"><input value={newCategory} onChange={e=>setNewCategory(e.target.value)} placeholder="Add category" className="platform-input text-sm"/><button onClick={()=>{if(newCategory.trim()&&!categories.includes(newCategory.trim())){setCategories([...categories,newCategory.trim()]);setNewCategory("")}}} className="inline-flex items-center gap-2 platform-btn text-sm font-semibold"><Plus size={15}/>Add</button></div>}</div>
              {canEdit&&<button disabled={busy} onClick={()=>void saveCompany()} className="mt-5 inline-flex items-center gap-2 platform-btn platform-btn-primary disabled:opacity-50"><Save size={16}/>Save Visibility Settings</button>}
              {message&&<p className="mt-3 text-xs text-[var(--muted-foreground)]">{message}</p>}{error&&<p className="mt-3 text-xs text-red-600">{error}</p>}
            </div>
          </div>
        </section>

        <section>
          <div className="mb-4 flex items-end gap-3 border-b border-[var(--line)] pb-3">
            <div className="platform-icon"><MapPin size={17}/></div>
            <div><h2 className="text-xl font-semibold">Tracking Location</h2><p className="mt-1 text-sm text-[var(--muted-foreground)]">Choose one country or select Global as the location for this company’s visibility tracking.</p></div>
          </div>
          <div className="platform-card p-5 sm:p-6">
            <p className="mb-3 text-sm text-[var(--muted-foreground)]">Only one tracking location can be active at a time. Countries are listed in alphabetical order.</p>
            <div className="max-h-80 overflow-y-auto rounded-xl border border-[var(--line)] p-2">
              <label className="flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-semibold hover:bg-[var(--soft)]">
                <input type="radio" name="tracking-location" className="accent-[var(--green)]" checked={trackingLocations[0]==="GLOBAL"} disabled={!canEdit} onChange={()=>setTrackingLocations(["GLOBAL"])}/>
                <span>Global</span>
              </label>
              <div className="my-1 border-t border-[var(--line)]"/>
              {countryOptions.map(option=><label key={option.value} className="flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2 text-sm hover:bg-[var(--soft)]">
                <input type="radio" name="tracking-location" className="accent-[var(--green)]" checked={trackingLocations[0]===option.value} disabled={!canEdit} onChange={()=>setTrackingLocations([option.value])}/>
                <span>{option.label}</span>
              </label>)}
            </div>
            {canEdit&&<button disabled={busy||trackingLocations.length!==1} onClick={()=>void saveTrackingMarket()} className="mt-5 inline-flex items-center justify-center gap-2 platform-btn platform-btn-primary disabled:opacity-50"><Save size={15}/>Save Tracking Location</button>}
          </div>
        </section>

        <section>
          <div className="mb-4 flex items-end gap-3 border-b border-[var(--line)] pb-3">
            <div className="platform-icon"><Eye size={17}/></div>
            <div>
              <h2 className="text-xl font-semibold">AI Answer Engine Connections</h2>
              <p className="mt-1 text-sm text-[var(--muted-foreground)]">Set up the AI answer engines used to collect visibility data. Each tracking run uses one engine. A ChatGPT key is always needed, because it also reads the companies named in each answer.</p>
            </div>
          </div>

          <div className="platform-card overflow-hidden">
            <div className="platform-card-header">
              <h3 className="text-lg font-semibold">LLM API Keys</h3>
              <p className="mt-1 text-sm text-[var(--muted-foreground)]">API keys are hidden after they are saved. Only the last four characters are displayed.</p>
            </div>
            <div className="p-5 sm:p-6">
              <div className="grid gap-4 lg:grid-cols-2">
                {providers.map(([id,label])=>{
                  const c=llms[id];
                  return (
                    <div key={id} className="ops-card p-5">
                      <div className="flex items-center justify-between">
                        <div>
                          <h4 className="font-semibold">{label}</h4>
                          <p className="mt-1 text-xs">{c?.enabled&&c.last4?<span className="font-medium text-[var(--green)]">✓ API key saved · ••••{c.last4}</span>:<span className="text-[var(--muted-foreground)]">API key not configured</span>}</p><label className="mt-3 block text-xs font-semibold">Model</label><select disabled={!canEdit||Boolean(providerBusy[id])} value={c?.model_id||defaultModels[id]} onChange={e=>void saveModel(id,e.target.value)} className="mt-1 w-full platform-input text-sm">{(modelOptions[id]||[]).map(opt=><option key={opt.value} value={opt.value}>{opt.label}</option>)}</select><p className="mt-1 text-[11px] text-[var(--muted-foreground)]">{providerBusy[id]==="model"?"Saving model…":c?.model_id?"Saved model: "+(modelOptions[id]?.find(opt=>opt.value===c.model_id)?.label||c.model_id):"Model selection is saved immediately. Google AI Overview specifies the extraction service; its integration is separate."}</p>
                        </div>
                        {c?.enabled && c?.last4 && <span className="rounded-full bg-[var(--soft)] px-2.5 py-1 text-xs font-bold text-[var(--green)]">Key active</span>}
                      </div>

                      {canEdit && (
                        <div className="mt-4 flex gap-2">
                          <div className="relative flex-1">
                            <input type={show[id]?"text":"password"} value={keys[id]||""} onChange={e=>setKeys({...keys,[id]:e.target.value})} placeholder={c?.last4?"Enter a replacement key":"Paste API key"} className="w-full platform-input pr-10 text-sm"/>
                            <button onClick={()=>setShow({...show,[id]:!show[id]})} className="absolute right-3 top-1/2 -translate-y-1/2 text-[#66736c]">
                              {show[id]?<EyeOff size={16}/>:<Eye size={16}/>}
                            </button>
                          </div>
                          <button onClick={()=>saveKey(id)} disabled={!keys[id]?.trim()||Boolean(providerBusy[id])} className="rounded-xl bg-[var(--primary)] px-4 py-2.5 text-sm font-semibold text-[var(--primary-foreground)] disabled:opacity-40">{providerBusy[id]==="key"?"Saving…":"Save API Key"}</button>
                          {c?.enabled && <button disabled={Boolean(providerBusy[id])} onClick={()=>removeKey(id)} className="rounded-xl border border-red-200 px-3 py-2.5 text-[var(--danger)] disabled:opacity-50"><Trash2 size={16}/></button>}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        <section>
          <div className="mb-4 flex items-end gap-3 border-b border-[var(--line)] pb-3">
            <div className="platform-icon"><Settings2 size={17}/></div>
            <div>
              <h2 className="text-xl font-semibold">Platform Settings</h2>
              <p className="mt-1 text-sm text-[var(--muted-foreground)]">Choose how the platform is displayed while you work.</p>
            </div>
          </div>

          <div className="platform-card overflow-hidden">
            <div className="platform-card-header">
              <h3 className="text-lg font-semibold">Appearance &amp; Preferences</h3>
              <p className="mt-1 text-sm text-[var(--muted-foreground)]">These display preferences apply only to your account.</p>
            </div>
            <div className="p-5 sm:p-6">
              <div className="grid gap-5 md:grid-cols-3">
                <label className="text-sm font-semibold">
                  Theme
                  <select value={preferences.theme} onChange={e=>{const next=e.target.value as "light"|"dark";setPreferences({...preferences,theme:next});setTheme(next)}} className="mt-2 w-full platform-input">
                    <option value="light">Light</option><option value="dark">Dark</option>
                  </select>
                </label>
                <label className="text-sm font-semibold">
                  Text size
                  <select value={preferences.text_size} onChange={e=>setPreferences({...preferences,text_size:Number(e.target.value)})} className="mt-2 w-full platform-input">
                    {[75,90,100,110,125].map(v=><option key={v} value={v}>{v}%</option>)}
                  </select>
                </label>
                <label className="text-sm font-semibold">
                  Platform scale
                  <select value={preferences.scale} onChange={e=>setPreferences({...preferences,scale:Number(e.target.value)})} className="mt-2 w-full platform-input">
                    {[75,90,100,110,125].map(v=><option key={v} value={v}>{v}%</option>)}
                  </select>
                </label>
              </div>
              <button onClick={savePreferences} disabled={busy} className="mt-6 inline-flex items-center gap-2 platform-btn disabled:opacity-50">
                <Save size={16}/> Save platform settings
              </button>
            </div>
          </div>
        </section>

        <section>
          <div className="mb-4 flex items-end gap-3 border-b border-[var(--line)] pb-3"><div className="platform-icon"><UserRound size={17}/></div><div><h2 className="text-xl font-semibold">Account Settings</h2><p className="mt-1 text-sm text-[var(--muted-foreground)]">Your personal account details and sign-in credentials.</p></div></div>
          <div className="platform-card overflow-hidden">
            <div className="platform-card-header"><div className="flex items-start gap-3"><div className="platform-icon"><UserRound size={17}/></div><div><h3 className="text-lg font-semibold">Account</h3><p className="mt-1 text-sm text-[var(--muted-foreground)]">Update your personal account details and sign-in information.</p></div></div></div>
            <div className="grid gap-5 p-5 sm:p-6 lg:grid-cols-2">
              <div><label className="text-sm font-semibold" htmlFor="account-name">Name</label><p className="mt-1 text-xs text-[var(--muted-foreground)]">The name displayed in your workspace.</p><input id="account-name" value={accountName} onChange={e=>setAccountName(e.target.value)} disabled={accountSaving} className="mt-2 w-full platform-input" placeholder="Your Name"/></div>
              <div><label className="text-sm font-semibold" htmlFor="account-email">Email</label><p className="mt-1 text-xs text-[var(--muted-foreground)]">You may need to confirm the change when you update your email address.</p><div className="relative mt-2"><Mail size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--muted-foreground)]"/><input id="account-email" type="email" value={accountEmail} onChange={e=>setAccountEmail(e.target.value)} disabled={accountSaving} className="w-full platform-input pl-10" placeholder="you@company.com"/></div></div>
              <div><label className="text-sm font-semibold" htmlFor="account-password">New Password</label><p className="mt-1 text-xs text-[var(--muted-foreground)]">Leave this field blank to keep your current password. New passwords must contain at least 8 characters.</p><input id="account-password" type="password" minLength={8} value={password} onChange={e=>setPassword(e.target.value)} disabled={accountSaving} className="mt-2 w-full platform-input" placeholder="New Password"/></div>
              <div><label className="text-sm font-semibold" htmlFor="account-password-confirm">Confirm New Password</label><p className="mt-1 text-xs text-[var(--muted-foreground)]">Enter the new password again to confirm it.</p><input id="account-password-confirm" type="password" value={confirmPassword} onChange={e=>setConfirmPassword(e.target.value)} disabled={accountSaving} className="mt-2 w-full platform-input" placeholder="Confirm New Password"/></div>
              <div className="flex flex-wrap items-center gap-3 lg:col-span-2"><button type="button" onClick={()=>void saveAccount()} disabled={accountSaving} className="inline-flex items-center gap-2 platform-btn platform-btn-primary"><Check size={15}/>{accountSaving?"Saving…":"Save Account Details"}</button>{accountMessage&&<span className="text-xs text-[var(--muted-foreground)]">{accountMessage}</span>}{accountError&&<span className="text-xs text-red-600">{accountError}</span>}</div>
            </div>
          </div>
        </section>
        <section>
          <div className="mb-4 flex items-end gap-3 border-b border-[var(--line)] pb-3"><div className="platform-icon"><LogOut size={17}/></div><div><h2 className="text-xl font-semibold">Log Out</h2><p className="mt-1 text-sm text-[var(--muted-foreground)]">Sign out of this account on the current device.</p></div></div>
          <div className="platform-card"><div className="flex flex-wrap items-center justify-between gap-4 p-5 sm:p-6"><div><p className="text-sm font-semibold">Log Out</p><p className="mt-1 text-xs text-[var(--muted-foreground)]">You can sign in again from the login page.</p></div><button type="button" onClick={()=>void logOut()} disabled={loggingOut} className="inline-flex items-center gap-2 rounded-xl border border-[var(--line)] px-4 py-2.5 text-sm font-semibold hover:bg-[var(--soft)] disabled:opacity-50"><LogOut size={15}/>{loggingOut?"Logging Out…":"Log Out"}</button>{logoutError&&<p className="w-full text-xs text-red-600">{logoutError}</p>}</div></div>
        </section>
        {canEdit&&<section>
          <div className="mb-4 flex items-end gap-3 border-b border-red-300 pb-3">
            <div className="platform-icon text-red-600"><Trash2 size={17}/></div>
            <div><h2 className="text-xl font-semibold">Danger Zone</h2><p className="mt-1 text-sm text-[var(--muted-foreground)]">Permanently delete this project and all data associated with it.</p></div>
          </div>
          <div className="rounded-2xl border border-red-300 bg-[var(--card)] p-5 sm:p-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <h3 className="font-semibold text-red-700">Delete Project</h3>
                <p className="mt-1 max-w-2xl text-sm text-[var(--muted-foreground)]">Deleting this project permanently removes its tracking history, AI responses, citations, reports, competitors, prompts, API key configurations, project members and stored files. This action cannot be undone.</p>
                <p className="mt-2 text-sm font-semibold">Company: <span className="font-bold">{company.company_name||"…"}</span></p>
              </div>
              <button type="button" onClick={()=>{setDeleteConfirmation("");setDeleteError("");setDeleteDialogOpen(true);}} className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-red-300 bg-red-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-red-700">
                <Trash2 size={15}/>Delete Project
              </button>
            </div>
          </div>
        </section>}
        {deleteDialogOpen&&<div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/65 p-4">
          <div role="dialog" aria-modal="true" aria-labelledby="delete-project-title" aria-describedby="delete-project-description" className="w-full max-w-lg rounded-2xl border border-red-300 bg-[var(--card)] p-5 shadow-2xl sm:p-6">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-start gap-3">
                <div className="rounded-xl bg-red-100 p-2 text-red-700"><Trash2 size={20}/></div>
                <div><h2 id="delete-project-title" className="text-lg font-bold text-red-700">Delete Project Permanently?</h2><p className="mt-1 text-sm text-[var(--muted-foreground)]">This action cannot be undone.</p></div>
              </div>
              <button type="button" onClick={()=>setDeleteDialogOpen(false)} disabled={deleteBusy} aria-label="Close" className="rounded-lg p-1.5 text-[var(--muted-foreground)] hover:bg-[var(--soft)] disabled:opacity-50"><X size={18}/></button>
            </div>
            <p id="delete-project-description" className="mt-5 text-sm text-[var(--foreground)]">All data associated with this project will be permanently deleted, including visibility records, AI responses, citations, prompts, competitors, reports, API keys and stored files. Project members will also lose access.</p>
            <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-red-800">Company name</p>
              <p className="mt-1 break-words text-base font-bold text-red-900">{company.company_name}</p>
            </div>
            <label className="mt-5 block text-sm font-semibold" htmlFor="delete-project-confirmation">To confirm, type the company name exactly as shown above.
              <input id="delete-project-confirmation" autoComplete="off" spellCheck={false} value={deleteConfirmation} onChange={e=>{setDeleteConfirmation(e.target.value);setDeleteError("");}} disabled={deleteBusy} placeholder="Type the company name" className="mt-2 w-full platform-input"/>
            </label>
            {deleteError&&<p role="alert" className="mt-3 rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-800">{deleteError}</p>}
            <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button type="button" onClick={()=>setDeleteDialogOpen(false)} disabled={deleteBusy} className="platform-btn disabled:opacity-50">Cancel</button>
              <button type="button" onClick={()=>void permanentlyDeleteProject()} disabled={deleteBusy||deleteConfirmation.trim()!==company.company_name.trim()||!company.company_name.trim()} className="inline-flex items-center justify-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-40">
                <Trash2 size={15}/>{deleteBusy?"Deleting project…":"Delete Project Permanently"}
              </button>
            </div>
          </div>
        </div>}
      </div>
    </div>
  </>
 );
}
