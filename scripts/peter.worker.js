// A visible notification for every delivered push, even if its payload is malformed.
self.addEventListener('push',event=>{
 let msg;
 try{msg=event.data.json()}catch{}
 const ok=msg&&typeof msg.body==='string'&&typeof msg.title==='string'&&['peter-duo','peter-read','peter-test'].includes(msg.tag);
 event.waitUntil(self.registration.showNotification(ok?msg.title.slice(0,60):'LectorApp',{
  body:ok?msg.body.slice(0,210):'Tu espacio de lectura te espera.',tag:ok?msg.tag:'peter',
  data:{peter:ok&&msg.view==='duo'?'duo':'entrenador'},lang:'es',icon:'/install/app-192.png',badge:'/lector.png'
 }))
});
self.addEventListener('notificationclick',event=>{
 const view=event.notification.data?.peter;
 if(!['duo','entrenador'].includes(view))return;
 event.notification.close();
 const target=self.location.origin+'/aula?vista='+view+'&entrada=1';
 event.waitUntil((async()=>{
  const windows=await self.clients.matchAll({type:'window',includeUncontrolled:true});
  const tab=windows.find(c=>c.url===target);
  if(tab)return tab.focus();
  return self.clients.openWindow(target)
 })())
});
