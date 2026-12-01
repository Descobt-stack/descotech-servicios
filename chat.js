'use strict';

const ticketTokens=Object.create(null);
const chatPanel=document.getElementById('chatPanel');
const chatLauncher=document.getElementById('chatLauncher');
const chatMessages=document.getElementById('chatMessages');
const chatChoices=document.getElementById('chatChoices');
const chatComposer=document.getElementById('chatComposer');
const chatInput=document.getElementById('chatInput');
let inputHandler=null;
let inputValidator=null;
let inputError='Revisa el dato e inténtalo otra vez.';
let draft={};
let pendingQuote=null;
let saving=false;let preferredDay=null;const S=window.DescoShared;const extra=document.getElementById('chatExtra');

const equipmentOptions=[
  {label:'Laptop',value:'Laptop'},
  {label:'PC de escritorio',value:'PC'},
  {label:'Consola de videojuegos',value:'Consola'},
  {label:'Ensamblaje de un nuevo equipo',value:'Nuevo equipo'}
];
const serviceCatalog={
  Laptop:[
    {label:'No enciende o presenta una falla',value:'Diagnóstico',problem:true,price:550},
    {label:'Está lenta o se calienta',value:'Rendimiento / temperatura',problem:true,price:600},
    {label:'Windows o programas fallan',value:'Windows / software',problem:true,price:500},
    {label:'Necesita mantenimiento',value:'Mantenimiento',problem:false,price:600},
    {label:'Mejorar componentes',value:'Upgrade',problem:false,price:500},
    {label:'Gaming: bajos FPS o cierres',value:'Optimización gaming',problem:true,price:550},
    {label:'Asesoría de cómputo',value:'Asesoría de cómputo',problem:false,price:500},
    {label:'Asesoría de programación',value:'Asesoría de programación',problem:false,price:500}
  ],
  PC:[
    {label:'No enciende o presenta una falla',value:'Diagnóstico',problem:true,price:500},
    {label:'Está lenta o se calienta',value:'Rendimiento / temperatura',problem:true,price:500},
    {label:'Windows o programas fallan',value:'Windows / software',problem:true,price:500},
    {label:'Necesita mantenimiento',value:'Mantenimiento',problem:false,price:500},
    {label:'Mejorar componentes',value:'Upgrade',problem:false,price:500},
    {label:'Gaming: bajos FPS o cierres',value:'Optimización gaming',problem:true,price:500},
    {label:'Configurar OBS o streaming',value:'OBS / streaming',problem:false,price:700},
    {label:'Asesoría de cómputo',value:'Asesoría de cómputo',problem:false,price:500},
    {label:'Asesoría de programación',value:'Asesoría de programación',problem:false,price:500}
  ],
  Consola:[
    {label:'Mantenimiento completo (limpieza y pasta térmica)',value:'Mantenimiento de consola',problem:false,price:null},
    {label:'Se calienta o hace mucho ruido',value:'Temperatura / ventilación',problem:true,price:null},
    {label:'Revisión de ajustes básicos',value:'Ajustes básicos de consola',problem:false,price:500}
  ],
  'Nuevo equipo':[
    {label:'Ensamblaje completo',value:'Ensamblaje completo',problem:false,price:700},
    {label:'Cotización de componentes',value:'Cotización de componentes',problem:false,price:500},
    {label:'Investigación y comparación',value:'Investigación de componentes',problem:false,price:500},
    {label:'Validar compatibilidad',value:'Validación de compatibilidad',problem:false,price:500},
    {label:'Asesoría de compra',value:'Asesoría de compra',problem:false,price:500},
    {label:'PC para trabajo, estudio o gaming',value:'PC a la medida',problem:false,price:700}
  ]
};

function now(){return new Date().toLocaleTimeString('es-MX',{hour:'2-digit',minute:'2-digit',hour12:true,timeZone:'America/Mexico_City'})}
function escapeHtml(value){return String(value).replace(/[&<>'"]/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[char]))}
function addMessage(text,type='bot',html=''){
  const bubble=document.createElement('div');bubble.className=`chatMessage ${type}`;
  bubble.innerHTML=html||`${escapeHtml(text)}<time>${now()}</time>`;chatMessages.appendChild(bubble);
  requestAnimationFrame(()=>{chatMessages.scrollTop=chatMessages.scrollHeight});
}
function showChoices(items){extra.hidden=true;extra.replaceChildren();
  chatChoices.replaceChildren();
  items.forEach(item=>{
    const button=document.createElement('button');button.type='button';button.className='chatChoice';button.textContent=item.label;button.disabled=!!item.disabled;
    button.addEventListener('click',()=>{addMessage(item.label,'user');chatChoices.replaceChildren();item.action()});chatChoices.appendChild(button);
  });
}
function askInput(question,placeholder,handler,options={}){extra.hidden=true;extra.replaceChildren();
  addMessage(question);chatChoices.replaceChildren();chatComposer.hidden=false;
  chatInput.type=options.type||'text';chatInput.inputMode=options.inputMode||'';chatInput.min=options.min||'';
  chatInput.maxLength=options.maxLength||500;chatInput.placeholder=placeholder;chatInput.value='';inputHandler=handler;inputValidator=options.validate||null;inputError=options.error||inputError;
  setTimeout(()=>chatInput.focus(),50);
}
function finishInput(){chatInput.value='';chatComposer.hidden=true;chatInput.type='text';chatInput.inputMode='';chatInput.min='';inputHandler=null;inputValidator=null}
function dateISO(offset=0){const date=new Date();date.setDate(date.getDate()+offset);return `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`}
function formatDate(iso){return new Intl.DateTimeFormat('es-MX',{weekday:'short',day:'numeric',month:'short'}).format(new Date(`${iso}T12:00:00`))}
function estimate(){const r=S.lookup(draft.device||'',draft.service||'');return r&&r.price!==null?`${r.fixed?'':'Aprox. desde '}$${r.price.toLocaleString('es-MX')} MXN`:'Sujeta a revisión'}
function phoneDigits(value){return value.replace(/\D/g,'')}
function mainMenu(greeting=true){
  if(greeting)addMessage('¡Hola! Soy Nova, el asistente de DescoTech. 😊 ¿Tu equipo necesita mantenimiento o tienes algún problema? Te ayudo a saber el precio, solicitar una cita o revisar tu pedido.');
  showChoices([
    {label:'Solicitar mantenimiento o reparación',action:startQuote},
    {label:'Consultar mi pedido',action:checkRequest},
    {label:'Ver precios',action:showPrices},
    {label:'¿Qué incluye el mantenimiento?',action:showScope},{label:'Tengo una pregunta',action:askFreeQuestion}
  ]);
}
async function startQuote(prefill=null){
  try{await S.catalog()}catch{addMessage('No pude cargar los servicios. Intenta de nuevo.');return}
  if(saving)return;
  pendingQuote=prefill&&typeof prefill==='object'?prefill:null;
  draft={};
  askInput('¡Claro! Empecemos por lo más sencillo: ¿cómo te llamas?','Tu nombre',value=>{
    draft.name=value.trim().slice(0,60);askPhone();
  },{validate:value=>value.trim().length>=2,error:'Escribe al menos dos letras de tu nombre.'});
}
function askPhone(){
  askInput(`Gracias, ${draft.name}. ¿A qué número podemos contactarte para confirmar la cita? Solo se usará para atender esta solicitud.`,'10 dígitos',value=>{
    draft.phone=phoneDigits(value);
    if(pendingQuote){const p=pendingQuote;pendingQuote=null;draft.device=p.device;draft.service=p.service;draft.serviceValue=p.price;draft.isProblem=false; if(window.DescoConsoleModels.some(m=>m.label===p.device)&&p.service==='Mantenimiento / limpieza')draft.service='Mantenimiento de consola';if(p.details.length>=10){draft.details=p.details.slice(0,700);askDate()}else askSummary();}else askEquipment();
  },{type:'tel',inputMode:'tel',validate:value=>phoneDigits(value).length>=10&&phoneDigits(value).length<=15,error:'Escribe un número válido de 10 a 15 dígitos.'});
}
function askEquipment(){
  addMessage('¿Qué equipo vamos a revisar?');
  showChoices(equipmentOptions.map(option=>({label:option.label,action:()=>chooseEquipment(option)})));
}
function chooseEquipment(option){
  if(option.value==='Consola'){
    addMessage('¿Qué modelo de consola tienes?');
    showChoices([
      ...window.DescoConsoleModels.filter(m=>S.rows().some(r=>r.device===m.label)).map(model=>({label:model.label,action:()=>chooseConsole(model)})),
      {label:'Otra consola (cotización previa)',action:()=>chooseConsole({label:'Otra consola',price:null})}
    ]);
    return;
  }
  draft.device=option.value;addMessage(option.value==='Nuevo equipo'?'¿Qué te gustaría hacer con tu nuevo equipo?':'¿Cuál opción se parece más a lo que está pasando?');
  showChoices(S.rows().filter(r=>r.device===option.value).map(r=>({label:r.service,action:()=>chooseService({value:r.service,price:r.price,problem:false})})));
}
function chooseConsole(model){
  draft.device=model.label;
  addMessage('¿Qué servicio necesitas para tu consola?');
  showChoices(S.rows().filter(r=>r.device===model.label).map(r=>({label:r.service,action:()=>chooseService({value:r.service,price:r.price,problem:false})})));
}
function chooseService(option){draft.service=option.value;draft.serviceValue=option.price;draft.isProblem=option.problem;if(option.problem)askDuration();else askSummary()}
function askDuration(){
  addMessage('¿Cuánto tiempo llevas con este problema?');
  showChoices([
    {label:'Menos de 24 horas',action:()=>setDuration('Menos de 24 horas')},
    {label:'De 2 a 7 días',action:()=>setDuration('De 2 a 7 días')},
    {label:'De 1 a 4 semanas',action:()=>setDuration('De 1 a 4 semanas')},
    {label:'Más de un mes',action:()=>setDuration('Más de un mes')},
    {label:'Sucede de forma intermitente',action:()=>setDuration('Intermitente')}
  ]);
}
function setDuration(duration){draft.issueDuration=duration;askSummary()}
function askSummary(){
  const prompt=draft.isProblem?'Cuéntame qué ocurre, cuándo sucede y si aparece algún mensaje de error.':'Cuéntame un poquito más sobre lo que necesitas. Así podremos preparar tu servicio.';
  askInput(prompt,'Escribe un resumen breve…',value=>{draft.details=value.trim().slice(0,700);askDate()},
    {validate:value=>value.trim().length>=10,error:'Agrega un poco más de información, al menos 10 caracteres.'});
}
async function askDate(){finishInput();const selected=preferredDay;preferredDay=null;addMessage('¿Cuándo quieres dejar tu equipo? Hay máximo dos recepciones por día. La cita debe confirmarla el ingeniero.');await chooseWeek(selected||S.today())}
async function chooseWeek(start){showChoices([]);try{const days=await S.agenda(start,S.shift(start,6));if(chatPanel.hidden)return;showChoices([...days.map(r=>({label:S.format(r.day)+' · '+(r.blocked?'🔒 Cerrado':r.remaining?r.remaining+' cupo(s)':'Ocupado'),disabled:r.blocked||!r.remaining,action:()=>setDate(r.day)})),{label:'Semana siguiente',action:()=>chooseWeek(S.shift(start,7))},...(start>S.today()?[{label:'Semana anterior',action:()=>chooseWeek(S.shift(start,-7)<S.today()?S.today():S.shift(start,-7))}]:[])]);}catch{addMessage('No pude verificar disponibilidad.');showChoices([{label:'Reintentar',action:()=>chooseWeek(start)}])}}
async function setDate(value){draft.appointmentDate=value;showChoices([]);try{const days=await S.agenda(value,value);if(!days[0]?.remaining){addMessage('Ese día ya no está disponible.');return askDate()}const slots=await S.slots(value);addMessage('Elige una hora para dejar tu equipo el '+S.format(value)+'.');showChoices([...slots.map(s=>({label:s,action:()=>setTime(s)})),{label:'Cambiar día',action:askDate}])}catch{addMessage('No pude verificar los horarios.');showChoices([{label:'Intentar otra vez',action:askDate}])}}
function setTime(value){draft.appointmentTime=value;showSummary()}
function showSummary(){
  const duration=draft.issueDuration?`\nTiempo con la falla: ${draft.issueDuration}`:'';
  addMessage(`Así quedaría tu solicitud:\n\nNombre: ${draft.name}\nTeléfono: ${draft.phone}\nEquipo: ${draft.device}\nServicio: ${draft.service}${duration}\nResumen: ${draft.details}\nDía: ${formatDate(draft.appointmentDate)}\nHorario: ${draft.appointmentTime}\nCotización inicial: ${estimate()}\n\nNada se compra o reemplaza sin tu autorización. El precio y la cita se confirman después de revisar el caso.`);
  showChoices([{label:'Confirmar solicitud',action:saveRequest},{label:'Volver a empezar',action:startQuote}]);
}
function readTokens(){return ticketTokens}
function rememberToken(id,token){ticketTokens[id]=token}
async function saveRequest(){
  if(saving)return;saving=true;showChoices([]);addMessage('Estoy registrando tu solicitud…');
  try{
    const rows=await window.DescoBackend.rpc('create_public_request',{p_customer_name:draft.name,p_customer_phone:draft.phone,p_device:draft.device,p_service:draft.service,p_service_value:draft.serviceValue||0,p_details:draft.details,p_issue_duration:draft.issueDuration||'No aplica',p_appointment_date:draft.appointmentDate,p_appointment_time:draft.appointmentTime});
    const r=rows[0];if(!r?.ticket_id||!r?.access_token)throw Error('Respuesta incompleta');
    rememberToken(r.ticket_id,r.access_token);window.dispatchEvent(new Event('descotech:booked'));
    addMessage('¡Listo! Tu solicitud llegó a DescoTech. La cita queda pendiente de confirmación. Guarda tu folio y código privado para consultar desde cualquier dispositivo.');
    addMessage('', 'bot', '<strong>Folio</strong><span class="chatFolio">'+escapeHtml(r.ticket_id)+'</span><strong>Código privado</strong><span class="chatCode">'+escapeHtml(r.access_token)+'</span><time>'+now()+'</time>');
    showChoices([{label:'Consultar mi pedido',action:()=>showRequest(r.ticket_id,r.access_token)},{label:'Menú principal',action:()=>mainMenu(false)}]);
    extra.hidden=false;const field=document.createElement('textarea');field.readOnly=true;field.rows=2;field.value=S.credential(r.ticket_id,r.access_token);field.setAttribute('aria-label','Folio y código privado');const copy=document.createElement('button');copy.type='button';copy.textContent='Copiar acceso completo';copy.addEventListener('click',async()=>{const ok=await S.copy(field.value,field);copy.textContent=ok?'Copiado correctamente':'Selecciona y copia manualmente';});extra.append(field,copy);

  }catch(e){addMessage('No pude confirmar el registro. Revisa tu conexión. Antes de reenviar, comprueba si recibiste un folio; si no, puedes intentarlo otra vez.');showChoices([{label:'Elegir otro horario',action:askDate},{label:'Reintentar registro',action:saveRequest},{label:'Menú principal',action:()=>mainMenu(false)}]);}finally{saving=false}
}
function checkRequest(){if(saving)return;askInput('Pega el acceso completo que te entregué (folio y código). También puedes escribir solo el folio.','Folio y código privado',raw=>{const p=S.parse(raw);const token=p.code||readTokens()[p.id];if(token)return showRequest(p.id,token);askInput('Ahora pega tu código privado.','Código privado',code=>showRequest(p.id,S.parse(code).code),{type:'password',validate:code=>!!S.parse(code).code,error:'Revisa el código.'})},{type:'password',maxLength:350,validate:raw=>!!S.parse(raw).id,error:'No encontré un folio válido.'})}
async function showRequest(id,token){
  try{
    const rows=await window.DescoBackend.rpc('get_public_request',{p_ticket_id:id,p_access_token:token});const r=rows[0];
    if(!r){addMessage('No encontré ese pedido con los datos que escribiste. Revisa el folio y el código privado.');showChoices([{label:'Intentar otra vez',action:checkRequest},{label:'Menú principal',action:()=>mainMenu(false)}]);return}
    rememberToken(id,token);
    const labels={new:'Recibido · pendiente de revisión',reviewing:'En revisión',waiting:'Necesitamos más información',approved:'Aprobado',closed:'Finalizado'};
    addMessage('Pedido '+r.ticket_id+'\nEstado: '+(labels[r.status]||r.status)+'\nServicio: '+r.service+'\nEstimado: '+r.estimate+'\nCita solicitada: '+formatDate(r.appointment_date)+' · '+r.appointment_time+(r.admin_reply?'\n\nMensaje del equipo: '+r.admin_reply:'')+(r.contact_approved&&r.contact_channel?'\nContacto: '+r.contact_channel:''));
    showChoices([{label:'Actualizar estado',action:()=>showRequest(id,token)},{label:'Consultar otro pedido',action:checkRequest},{label:'Menú principal',action:()=>mainMenu(false)}]);
  }catch(e){addMessage('No pude consultar el pedido en este momento. Intenta nuevamente.');showChoices([{label:'Reintentar',action:()=>showRequest(id,token)},{label:'Menú principal',action:()=>mainMenu(false)}]);}
}
function askFreeQuestion(){askInput('Cuéntame qué necesitas saber. No incluyas datos personales ni contraseñas.','Escribe tu pregunta',answerFree,{maxLength:300,validate:v=>v.length>=3,error:'Escribe una pregunta breve.'})}
async function answerFree(value){const q=value.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');if(/horario|entrega|recoger|recibir|dejar|domingo|sabado/.test(q)){addMessage('Puedes dejar equipos todos los días de 10:00 AM a 7:00 PM. Para recogerlos: entre semana de 5:30 PM a 7:00 PM y fines de semana de 10:00 AM a 7:00 PM. Los festivos están cerrados. El ingeniero debe confirmar cada cita.');}
else if(/folio|ticket|estatus|estado|pedido/.test(q)){return checkRequest()}
else if(/precio|cuanto|costo|cobran|tarifa/.test(q)){try{await S.catalog();const matches=S.rows().filter(r=>r.service==='Mantenimiento de consola'&&q.includes(r.device.toLowerCase()));if(matches.length){addMessage(matches.map(r=>r.device+': '+(r.price===null?'Previa cotización':'$'+r.price+' MXN')).join('\n'));}else return showPrices()}catch{addMessage('No pude consultar el catálogo ahora.');}}
else if(/pasta|limpieza|thermal|ventilador|incluye|mantenimiento/.test(q)){return showScope()}
else if(/cita|agenda|disponibilidad|cupo/.test(q)){addMessage('Puedes ver los cupos reales en la agenda de la página o solicitar una cita conmigo.')}
else {addMessage('No tengo una respuesta segura para esa pregunta. Puedo ayudarte a consultar precios, disponibilidad o registrar una solicitud para que la revise el ingeniero.')}
showChoices([{label:'Otra pregunta',action:askFreeQuestion},{label:'Solicitar servicio',action:startQuote},{label:'Menú principal',action:()=>mainMenu(false)}])}
function showScope(){addMessage('Incluye limpieza interna y externa, ventilador, disipador, pasta térmica, revisión de materiales térmicos y pruebas. Conservamos los thermal pads originales si están en buen estado. Si se necesitan nuevos, puedes proporcionar los compatibles o cotizarlos con nosotros.');showChoices([{label:'Ver precios',action:showPrices},{label:'Solicitar servicio',action:startQuote},{label:'Menú principal',action:()=>mainMenu(false)}])}
async function showPrices(){try{await S.catalog()}catch{addMessage('No pude consultar los precios.');return}addMessage('¿De qué equipo te gustaría conocer los precios?');showChoices([...new Set(S.rows().map(r=>r.device))].map(d=>({label:d,action:()=>showDevicePrices(d)})).concat({label:'Menú principal',action:()=>mainMenu(false)}));return;

  showChoices([{label:'Quiero revisar mi equipo',action:startQuote},{label:'Menú principal',action:()=>mainMenu(false)}]);
}
function showDevicePrices(d){addMessage(S.rows().filter(r=>r.device===d).map(r=>r.service+': '+(r.price===null?'Previa cotización':(r.fixed?'':'Desde ')+'$'+r.price+' MXN')).join('\n'));showChoices([{label:'Solicitar servicio',action:startQuote},{label:'Ver otro equipo',action:showPrices},{label:'Menú principal',action:()=>mainMenu(false)}])}
function resetChat(){if(saving)return;Object.keys(ticketTokens).forEach(k=>delete ticketTokens[k]);pendingQuote=null;draft={};finishInput();chatMessages.replaceChildren();chatChoices.replaceChildren();mainMenu()}
function openChat(){
  chatPanel.hidden=false;chatPanel.setAttribute('aria-hidden','false');chatLauncher.setAttribute('aria-expanded','true');document.body.classList.add('chatOpen');
  chatPanel.classList.remove('isOpening');requestAnimationFrame(()=>chatPanel.classList.add('isOpening'));if(!chatMessages.children.length)mainMenu();
  setTimeout(()=>document.getElementById('chatClose').focus(),50);
}
function closeChat(){if(!saving){extra.hidden=true;extra.replaceChildren();preferredDay=null;draft={};pendingQuote=null;Object.keys(ticketTokens).forEach(k=>delete ticketTokens[k]);finishInput();chatMessages.replaceChildren();chatChoices.replaceChildren();}chatPanel.hidden=true;chatPanel.setAttribute('aria-hidden','true');chatLauncher.setAttribute('aria-expanded','false');document.body.classList.remove('chatOpen');chatLauncher.focus()}

chatComposer.addEventListener('submit',event=>{
  event.preventDefault();const value=chatInput.value.trim();if(!value||!inputHandler)return;
  if(inputValidator&&!inputValidator(value)){addMessage(inputError);chatInput.focus();return}
  const handler=inputHandler;addMessage(chatInput.type==='password'?'•••••••• (código privado)':value,'user');finishInput();handler(value);
});
chatLauncher.addEventListener('click',()=>chatPanel.hidden?openChat():closeChat());
document.querySelectorAll('[data-open-chat]').forEach(button=>button.addEventListener('click',openChat));
document.getElementById('chatClose').addEventListener('click',closeChat);
document.getElementById('chatRestart').addEventListener('click',resetChat);
document.addEventListener('keydown',event=>{if(event.key==='Escape'&&!chatPanel.hidden)closeChat()});

window.DescoNova={startFromDay:day=>{if(saving)return;openChat();finishInput();preferredDay=day;startQuote()},startFromQuote:prefill=>{if(saving)return;openChat();finishInput();startQuote(prefill)}};
document.querySelectorAll('[data-status-chat]').forEach(btn=>btn.addEventListener('click',()=>{if(saving)return;openChat();finishInput();checkRequest()}));
