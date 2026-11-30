'use strict';

const CHAT_STORAGE='descotech_requests_v1';
const TOKEN_STORAGE='descotech_ticket_tokens_v1';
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
let saving=false;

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

function readRequests(){try{return JSON.parse(localStorage.getItem(CHAT_STORAGE))||[]}catch{return []}}
function writeRequests(requests){localStorage.setItem(CHAT_STORAGE,JSON.stringify(requests))}
function now(){return new Date().toLocaleTimeString('es-MX',{hour:'2-digit',minute:'2-digit'})}
function escapeHtml(value){return String(value).replace(/[&<>'"]/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[char]))}
function addMessage(text,type='bot',html=''){
  const bubble=document.createElement('div');bubble.className=`chatMessage ${type}`;
  bubble.innerHTML=html||`${escapeHtml(text)}<time>${now()}</time>`;chatMessages.appendChild(bubble);
  requestAnimationFrame(()=>{chatMessages.scrollTop=chatMessages.scrollHeight});
}
function showChoices(items){
  chatChoices.replaceChildren();
  items.forEach(item=>{
    const button=document.createElement('button');button.type='button';button.className='chatChoice';button.textContent=item.label;
    button.addEventListener('click',()=>{addMessage(item.label,'user');chatChoices.replaceChildren();item.action()});chatChoices.appendChild(button);
  });
}
function askInput(question,placeholder,handler,options={}){
  addMessage(question);chatChoices.replaceChildren();chatComposer.hidden=false;
  chatInput.type=options.type||'text';chatInput.inputMode=options.inputMode||'';chatInput.min=options.min||'';
  chatInput.placeholder=placeholder;chatInput.value='';inputHandler=handler;inputValidator=options.validate||null;inputError=options.error||inputError;
  setTimeout(()=>chatInput.focus(),50);
}
function finishInput(){chatComposer.hidden=true;chatInput.type='text';chatInput.inputMode='';chatInput.min='';inputHandler=null;inputValidator=null}
function makeFolio(){
  const existing=new Set(readRequests().map(request=>request.id));let id;
  do{id=`DT-${Math.floor(10000+Math.random()*90000)}`}while(existing.has(id));
  return id;
}
function dateISO(offset=0){const date=new Date();date.setDate(date.getDate()+offset);return `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`}
function formatDate(iso){return new Intl.DateTimeFormat('es-MX',{weekday:'short',day:'numeric',month:'short'}).format(new Date(`${iso}T12:00:00`))}
function estimate(){return draft.serviceValue?`${window.DescoConsoleModels.some(m=>m.label===draft.device)&&draft.service==='Mantenimiento de consola'?'':'Aprox. desde '}$${draft.serviceValue.toLocaleString('es-MX')} MXN`:'Sujeta a revisión'}
function phoneDigits(value){return value.replace(/\D/g,'')}
function accountChoice(){
  const session=window.DescoAccount?.getSession();
  return session?{label:'Mis tickets',action:()=>window.DescoAccount.open('login')}:{label:'Vincular o crear cuenta',action:()=>window.DescoAccount?.open('register')};
}
function mainMenu(greeting=true){
  if(greeting)addMessage('¡Hola! Soy Nova, el asistente de DescoTech. 😊 ¿Tu equipo necesita mantenimiento o tienes algún problema? Te ayudo a saber el precio, solicitar una cita o revisar tu pedido.');
  showChoices([
    {label:'Solicitar mantenimiento o reparación',action:startQuote},
    {label:'Consultar mi pedido',action:checkRequest},
    {label:'Ver precios',action:showPrices},
    {label:'¿Qué incluye el mantenimiento?',action:showScope}
  ]);
}
function startQuote(prefill=null){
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
      ...window.DescoConsoleModels.map(model=>({label:model.label,action:()=>chooseConsole(model)})),
      {label:'Otra consola (cotización previa)',action:()=>chooseConsole({label:'Otra consola',price:null})}
    ]);
    return;
  }
  draft.device=option.value;addMessage(option.value==='Nuevo equipo'?'¿Qué te gustaría hacer con tu nuevo equipo?':'¿Cuál opción se parece más a lo que está pasando?');
  showChoices(serviceCatalog[option.value].map(service=>({label:service.label,action:()=>chooseService(service)})));
}
function chooseConsole(model){
  draft.device=model.label;
  addMessage('¿Qué servicio necesitas para tu consola?');
  showChoices(serviceCatalog.Consola.map(service=>({label:service.label,action:()=>chooseService({...service,price:service.value==='Ajustes básicos de consola'?(model.price===null?null:service.price):model.price})})));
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
function askDate(){
  addMessage('¡Perfecto! ¿Qué día te viene mejor? Te confirmaremos el horario cuando revisemos tu solicitud.');
  showChoices([
    {label:`Hoy · ${formatDate(dateISO(0))}`,action:()=>setDate(dateISO(0))},
    {label:`Mañana · ${formatDate(dateISO(1))}`,action:()=>setDate(dateISO(1))},
    {label:'Elegir otra fecha',action:askCustomDate}
  ]);
}
function askCustomDate(){
  askInput('Selecciona el día que prefieres.','aaaa-mm-dd',value=>setDate(value),
    {type:'date',min:dateISO(0),validate:value=>/^\d{4}-\d{2}-\d{2}$/.test(value)&&value>=dateISO(0),error:'Selecciona una fecha válida a partir de hoy.'});
}
function setDate(value){
  draft.appointmentDate=value;addMessage(`¿En qué horario te resulta más cómodo el ${formatDate(value)}?`);
  showChoices([
    {label:'Mañana · 9:00 a 12:00',action:()=>setTime('9:00 a 12:00')},
    {label:'Tarde · 12:00 a 17:00',action:()=>setTime('12:00 a 17:00')},
    {label:'Después de las 17:00',action:()=>setTime('Después de las 17:00')}
  ]);
}
function setTime(value){draft.appointmentTime=value;showSummary()}
function showSummary(){
  const duration=draft.issueDuration?`\nTiempo con la falla: ${draft.issueDuration}`:'';
  addMessage(`Así quedaría tu solicitud:\n\nNombre: ${draft.name}\nTeléfono: ${draft.phone}\nEquipo: ${draft.device}\nServicio: ${draft.service}${duration}\nResumen: ${draft.details}\nDía: ${formatDate(draft.appointmentDate)}\nHorario: ${draft.appointmentTime}\nCotización inicial: ${estimate()}\n\nNada se compra o reemplaza sin tu autorización. El precio y la cita se confirman después de revisar el caso.`);
  showChoices([{label:'Confirmar solicitud',action:saveRequest},{label:'Volver a empezar',action:startQuote}]);
}
function readTokens(){try{return JSON.parse(localStorage.getItem(TOKEN_STORAGE))||{}}catch{return {}}}
function rememberToken(id,token){try{const tokens=readTokens();tokens[id]=token;localStorage.setItem(TOKEN_STORAGE,JSON.stringify(tokens))}catch{}}
async function saveRequest(){
  if(saving)return;saving=true;showChoices([]);addMessage('Estoy registrando tu solicitud…');
  try{
    const rows=await window.DescoBackend.rpc('create_public_request',{p_customer_name:draft.name,p_customer_phone:draft.phone,p_device:draft.device,p_service:draft.service,p_service_value:draft.serviceValue||0,p_details:draft.details,p_issue_duration:draft.issueDuration||'No aplica',p_appointment_date:draft.appointmentDate,p_appointment_time:draft.appointmentTime});
    const r=rows[0];if(!r?.ticket_id||!r?.access_token)throw Error('Respuesta incompleta');
    rememberToken(r.ticket_id,r.access_token);
    addMessage('¡Listo! Tu solicitud llegó a DescoTech. La cita queda pendiente de confirmación. Guarda tu folio y código privado para consultar desde cualquier dispositivo.');
    addMessage('', 'bot', '<strong>Folio</strong><span class="chatFolio">'+escapeHtml(r.ticket_id)+'</span><strong>Código privado</strong><span class="chatCode">'+escapeHtml(r.access_token)+'</span><time>'+now()+'</time>');
    showChoices([{label:'Copiar folio y código',action:async()=>{try{await navigator.clipboard.writeText(r.ticket_id+'\\n'+r.access_token);addMessage('Datos copiados. Guárdalos en un lugar seguro.')}catch{addMessage('Puedes seleccionar y copiar el folio y el código del mensaje anterior.')}showChoices([{label:'Consultar mi pedido',action:()=>showRequest(r.ticket_id,r.access_token)},{label:'Menú principal',action:()=>mainMenu(false)}])}},{label:'Consultar mi pedido',action:()=>showRequest(r.ticket_id,r.access_token)},{label:'Menú principal',action:()=>mainMenu(false)}]);
  }catch(e){addMessage('No pude confirmar el registro. Revisa tu conexión. Antes de reenviar, comprueba si recibiste un folio; si no, puedes intentarlo otra vez.');showChoices([{label:'Reintentar registro',action:saveRequest},{label:'Menú principal',action:()=>mainMenu(false)}]);}finally{saving=false}
}
function checkRequest(){
  if(saving)return;
  askInput('¿Cuál es el folio de tu solicitud?','DT-261130-ABC123',value=>{const id=value.trim().toUpperCase();const token=readTokens()[id];if(token)showRequest(id,token);else askInput('Ahora escribe tu código privado. Lo recibiste junto con el folio.','Código privado',code=>showRequest(id,code.trim()),{validate:code=>/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(code),error:'Revisa que el código esté completo.'})},{validate:v=>/^DT-\\d{6}-[A-F0-9]{6}$/i.test(v),error:'Escribe el folio completo, incluyendo los guiones.'});
}
async function showRequest(id,token){
  try{
    const rows=await window.DescoBackend.rpc('get_public_request',{p_ticket_id:id,p_access_token:token});const r=rows[0];
    if(!r){addMessage('No encontré ese pedido con los datos que escribiste. Revisa el folio y el código privado.');showChoices([{label:'Intentar otra vez',action:checkRequest},{label:'Menú principal',action:()=>mainMenu(false)}]);return}
    rememberToken(id,token);
    const labels={new:'Recibido · pendiente de revisión',reviewing:'En revisión',waiting:'Necesitamos más información',approved:'Aprobado',closed:'Finalizado'};
    addMessage('Pedido '+r.ticket_id+'\\nEstado: '+(labels[r.status]||r.status)+'\\nServicio: '+r.service+'\\nEstimado: '+r.estimate+'\\nCita solicitada: '+formatDate(r.appointment_date)+' · '+r.appointment_time+(r.admin_reply?'\\n\\nMensaje del equipo: '+r.admin_reply:'')+(r.contact_approved&&r.contact_channel?'\\nContacto: '+r.contact_channel:''));
    showChoices([{label:'Actualizar estado',action:()=>showRequest(id,token)},{label:'Consultar otro pedido',action:checkRequest},{label:'Menú principal',action:()=>mainMenu(false)}]);
  }catch(e){addMessage('No pude consultar el pedido en este momento. Intenta nuevamente.');showChoices([{label:'Reintentar',action:()=>showRequest(id,token)},{label:'Menú principal',action:()=>mainMenu(false)}]);}
}
function showScope(){addMessage('Incluye limpieza interna y externa, ventilador, disipador, pasta térmica, revisión de materiales térmicos y pruebas. Conservamos los thermal pads originales si están en buen estado. Si se necesitan nuevos, puedes proporcionar los compatibles o cotizarlos con nosotros.');showChoices([{label:'Ver precios',action:showPrices},{label:'Solicitar servicio',action:startQuote},{label:'Menú principal',action:()=>mainMenu(false)}])}
function showPrices(){
  addMessage('Tarifas de mantenimiento:\n• Mantenimiento PC: aprox. desde $500\n• Mantenimiento laptop: aprox. desde $600\n• PS4 FAT: $650\n• PS4 Slim: $600\n• PS4 Pro: $800\n• Xbox One S: $600\n• Xbox One X: $700\n• Xbox Series S: $650\n• Xbox Series X: $800\n• Otras consolas: previa cotización\n• Windows: aprox. desde $500\n• Upgrades: aprox. desde $500\n• Diagnóstico: aprox. desde $500\n• Optimización gaming: aprox. desde $500\n• PC a la medida: aprox. desde $700\n• Asesoría técnica: aprox. desde $500\n\nLas tarifas de PS4 y Xbox son fijas para mantenimiento general; materiales térmicos adicionales y refacciones se cotizan antes de trabajar. En consolas no realizamos soldaduras ni reparación de placas.');
  showChoices([{label:'Quiero revisar mi equipo',action:startQuote},{label:'Menú principal',action:()=>mainMenu(false)}]);
}
function resetChat(){if(saving)return;pendingQuote=null;draft={};finishInput();chatMessages.replaceChildren();chatChoices.replaceChildren();mainMenu()}
function openChat(){
  chatPanel.hidden=false;chatPanel.setAttribute('aria-hidden','false');chatLauncher.setAttribute('aria-expanded','true');document.body.classList.add('chatOpen');
  chatPanel.classList.remove('isOpening');requestAnimationFrame(()=>chatPanel.classList.add('isOpening'));if(!chatMessages.children.length)mainMenu();
  setTimeout(()=>document.getElementById('chatClose').focus(),50);
}
function closeChat(){chatPanel.hidden=true;chatPanel.setAttribute('aria-hidden','true');chatLauncher.setAttribute('aria-expanded','false');document.body.classList.remove('chatOpen');chatLauncher.focus()}

chatComposer.addEventListener('submit',event=>{
  event.preventDefault();const value=chatInput.value.trim();if(!value||!inputHandler)return;
  if(inputValidator&&!inputValidator(value)){addMessage(inputError);chatInput.focus();return}
  const handler=inputHandler;addMessage(chatInput.placeholder==='Código privado'?'•••••••• (código privado)':value,'user');finishInput();handler(value);
});
chatLauncher.addEventListener('click',()=>chatPanel.hidden?openChat():closeChat());
document.querySelectorAll('[data-open-chat]').forEach(button=>button.addEventListener('click',openChat));
document.getElementById('chatClose').addEventListener('click',closeChat);
document.getElementById('chatRestart').addEventListener('click',resetChat);
document.addEventListener('keydown',event=>{if(event.key==='Escape'&&!chatPanel.hidden)closeChat()});

window.DescoNova={startFromQuote:prefill=>{if(saving)return;openChat();finishInput();startQuote(prefill)}};
document.querySelectorAll('[data-status-chat]').forEach(btn=>btn.addEventListener('click',()=>{if(saving)return;openChat();finishInput();checkRequest()}));
