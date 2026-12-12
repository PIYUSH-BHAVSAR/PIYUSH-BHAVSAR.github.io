const $ = (selector) => document.querySelector(selector);
const config = window.PORTFOLIO_CONFIG || {};
let client;
let content;

function message(text, isError = false) { const node = $('#status'); node.textContent = text; node.classList.toggle('error', isError); }
function make(tag, text, className) { const node = document.createElement(tag); if (text != null) node.textContent = text; if (className) node.className = className; return node; }
function block(title, hint) { const section = make('section', null, 'edit-section'); section.append(make('h2', title)); if (hint) section.append(make('p', hint)); $('#editor-fields').append(section); return section; }
function fields(parent) { const node = make('div', null, 'fields'); parent.append(node); return node; }
function field(parent, labelText, value, onChange, options = {}) {
  const label = make('label', labelText, options.wide ? 'wide' : '');
  let input;
  if (options.textarea) input = make('textarea'); else { input = make('input'); input.type = options.type || 'text'; }
  input.value = value ?? '';
  input.addEventListener('input', () => onChange(input.value));
  label.append(input); parent.append(label); return input;
}
function checkbox(parent, labelText, value, onChange) { const label = make('label', labelText, 'checkbox'); const input = make('input'); input.type = 'checkbox'; input.checked = value !== false; input.addEventListener('change', () => onChange(input.checked)); label.prepend(input); parent.append(label); }
function button(parent, text, callback, className = '') { const node = make('button', text, className); node.type = 'button'; node.addEventListener('click', callback); parent.append(node); return node; }
function reorder(array, index, direction) { const next = index + direction; if (next < 0 || next >= array.length) return; [array[index], array[next]] = [array[next], array[index]]; renderEditor(); }

async function upload(file, onDone) {
  if (!file) return;
  if (!file.type.startsWith('image/') || file.size > 8 * 1024 * 1024) { message('Choose an image under 8 MB.', true); return; }
  const name = `${crypto.randomUUID()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, '-')}`;
  message('Uploading image…');
  const { error } = await client.storage.from('portfolio-media').upload(name, file, { contentType: file.type, upsert: false });
  if (error) { message(`Upload failed: ${error.message}`, true); return; }
  const { data } = client.storage.from('portfolio-media').getPublicUrl(name);
  onDone(data.publicUrl);
  renderEditor();
  message('Image uploaded. Save and publish to show it on the site.');
}
function uploadControl(parent, onDone, currentUrl) {
  const row = make('div', null, 'upload-row');
  const input = make('input'); input.type = 'file'; input.accept = 'image/*';
  input.addEventListener('change', () => upload(input.files?.[0], onDone));
  row.append(input);
  if (currentUrl) { const img = make('img', null, 'preview'); img.src = currentUrl; img.alt = 'Current image'; row.append(img); }
  parent.append(row);
}

function renderEditor() {
  const root = $('#editor-fields'); root.replaceChildren();
  const site = content.site;
  let section = block('Profile and first screen', 'These fields control the hero, contact details, and About section.');
  let grid = fields(section);
  [['Name','name'],['Role','role'],['Headline','headline'],['Introduction','intro'],['Availability','availability'],['Location','location'],['Email','email'],['Phone number','phone'],['GitHub URL','github'],['LinkedIn URL','linkedin'],['LeetCode URL','leetcode'],['ORCID URL','orcid'],['Résumé URL','resume'],['Portrait URL','portrait']].forEach(([label,key]) => field(grid,label,site[key],value => site[key]=value,{wide:['headline','intro','portrait'].includes(key),textarea:['headline','intro'].includes(key)}));
  field(grid,'About text',site.about,value=>site.about=value,{wide:true,textarea:true});
  uploadControl(section,value=>site.portrait=value,site.portrait);

  section = block('Highlights', 'Short, verified proof points shown beneath the portrait.');
  content.highlights.forEach((item,index) => {
    const details = make('details',null,'item'); details.open = true; details.append(make('summary',item.label || `Highlight ${index+1}`));
    const body = make('div',null,'item-body'); const fg = fields(body);
    field(fg,'Label',item.label,value=>item.label=value); field(fg,'Value',item.value,value=>item.value=value);
    const actions = make('div',null,'item-actions'); button(actions,'Move up',()=>reorder(content.highlights,index,-1),'small secondary'); button(actions,'Move down',()=>reorder(content.highlights,index,1),'small secondary'); button(actions,'Remove',()=>{content.highlights.splice(index,1);renderEditor();},'small danger');
    body.append(actions);details.append(body);section.append(details);
  });
  button(section,'+ Add highlight',()=>{content.highlights.push({label:'New highlight',value:''});renderEditor();},'add-button');

  section = block('Projects', 'Add, reorder, publish, or hide projects. Use your own screenshots when available.');
  content.projects.forEach((item,index) => {
    const details = make('details',null,'item'); details.append(make('summary',item.title || `Project ${index+1}`));
    const body = make('div',null,'item-body'); const fg = fields(body);
    [['Title','title'],['Category','category'],['Summary','summary'],['My contribution','contribution'],['Outcome','outcome'],['GitHub URL','github'],['Demo or paper URL','demo'],['Image URL','image']].forEach(([label,key])=>field(fg,label,item[key],value=>item[key]=value,{wide:['summary','contribution','outcome','image'].includes(key),textarea:['summary','contribution','outcome'].includes(key)}));
    field(fg,'Tech stack (comma separated)',(item.stack||[]).join(', '),value=>item.stack=value.split(',').map(x=>x.trim()).filter(Boolean),{wide:true});
    checkbox(fg,'Published',item.published,value=>item.published=value);
    uploadControl(body,value=>item.image=value,item.image);
    const actions = make('div',null,'item-actions'); button(actions,'Move up',()=>reorder(content.projects,index,-1),'small secondary'); button(actions,'Move down',()=>reorder(content.projects,index,1),'small secondary'); button(actions,'Remove',()=>{if(confirm(`Remove ${item.title}?`)){content.projects.splice(index,1);renderEditor();}},'small danger');
    body.append(actions);details.append(body);section.append(details);
  });
  button(section,'+ Add project',()=>{content.projects.push({id:crypto.randomUUID(),title:'New project',category:'',summary:'',contribution:'',outcome:'',stack:[],image:'',github:'',demo:'',published:false});renderEditor();},'add-button');

  section = block('Experience', 'Roles appear in this order on the site.');
  content.experience.forEach((item,index) => {
    const details = make('details',null,'item'); details.append(make('summary',`${item.role || 'Role'} — ${item.organization || ''}`));
    const body = make('div',null,'item-body'); const fg = fields(body);
    [['Role','role'],['Organization','organization'],['Period','period'],['Description','description']].forEach(([label,key])=>field(fg,label,item[key],value=>item[key]=value,{wide:key==='description',textarea:key==='description'}));
    const actions = make('div',null,'item-actions'); button(actions,'Move up',()=>reorder(content.experience,index,-1),'small secondary'); button(actions,'Move down',()=>reorder(content.experience,index,1),'small secondary'); button(actions,'Remove',()=>{content.experience.splice(index,1);renderEditor();},'small danger');
    body.append(actions);details.append(body);section.append(details);
  });
  button(section,'+ Add experience',()=>{content.experience.push({id:crypto.randomUUID(),role:'New role',organization:'',period:'',description:''});renderEditor();},'add-button');

  section = block('Publications', 'Add papers and research articles in the order you want them to appear.');
  content.publications.forEach((item,index) => {
    const details = make('details',null,'item'); details.open = true; details.append(make('summary',item.title || `Publication ${index+1}`));
    const body = make('div',null,'item-body'); const fg = fields(body);
    [['Title','title'],['Venue and date','venue'],['Description','description'],['Publication URL','url']].forEach(([label,key])=>field(fg,label,item[key],value=>item[key]=value,{wide:['title','description','url'].includes(key),textarea:key==='description'}));
    const actions = make('div',null,'item-actions'); button(actions,'Move up',()=>reorder(content.publications,index,-1),'small secondary'); button(actions,'Move down',()=>reorder(content.publications,index,1),'small secondary'); button(actions,'Remove',()=>{content.publications.splice(index,1);renderEditor();},'small danger');
    body.append(actions);details.append(body);section.append(details);
  });
  button(section,'+ Add publication',()=>{content.publications.push({title:'New publication',venue:'',description:'',url:''});renderEditor();},'add-button');
}

async function startEditor() {
  const response = await fetch('content.json');
  const bundled = await response.json();
  content = bundled;
  const { data, error } = await client.from('portfolio_content').select('content').eq('id',1).single();
  if (error) { message(`Database read failed: ${error.message}`,true); return; }
  if (data?.content && Object.keys(data.content).length) {
    content = { ...bundled, ...data.content, site: { ...bundled.site, ...(data.content.site || {}) } };
    if (content.site.portrait === 'assets/piyush-real-photo-black-hoodie.png') content.site.portrait = 'assets/piyush-real-photo-black-hoodie.webp';
    content.publications = Array.isArray(data.content.publications) ? data.content.publications : data.content.publication?.title ? [data.content.publication] : bundled.publications;
  }
  content.highlights = (content.highlights || []).map(item => item.label === 'GDG AI/ML chapter' ? { ...item, label: 'GDG on Campus SITRC Chapter' } : item);
  content.highlights ||= []; content.projects ||= []; content.experience ||= []; content.publications ||= []; content.site ||= {};
  delete content.publication;
  $('#login').hidden = true; $('#editor').hidden = false; $('#signout').hidden = false;
  renderEditor(); message('Editor ready.');
}

async function save() {
  const buttons = [$('#save'),$('#save-bottom')]; buttons.forEach(btn=>btn.disabled=true);
  message('Publishing changes…');
  try {
    const { data, error } = await client.from('portfolio_content').update({content,updated_at:new Date().toISOString()}).eq('id',1).select('id').single();
    if (error || !data) throw error || new Error('No row was updated. Check admin policy.');
    message('Published. Refresh the public site to see your changes.');
  } catch (error) { message(`Save failed: ${error.message}`,true); }
  finally { buttons.forEach(btn=>btn.disabled=false); }
}

async function init() {
  if (!config.supabaseUrl || !config.supabasePublishableKey || !window.supabase) { $('#setup').hidden=false; return; }
  client = window.supabase.createClient(config.supabaseUrl,config.supabasePublishableKey);
  const { data } = await client.auth.getSession();
  if (data.session) await startEditor(); else $('#login').hidden=false;
}
$('#login-form').addEventListener('submit',async event=>{event.preventDefault();message('Signing in…');const {error}=await client.auth.signInWithPassword({email:$('#login-email').value,password:$('#login-password').value});if(error){message(error.message,true);return;}await startEditor();});
$('#signout').addEventListener('click',async()=>{await client.auth.signOut();location.reload();});
$('#save').addEventListener('click',save);$('#save-bottom').addEventListener('click',save);
init().catch(error=>message(error.message,true));
