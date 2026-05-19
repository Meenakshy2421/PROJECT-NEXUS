const fs = require('fs');
const path = require('path');

const targetFilePath = path.resolve(__dirname, '../frontend/src/pages/SuperAdminDashboard.tsx');
let content = fs.readFileSync(targetFilePath, 'utf8');

// Normalize line endings to avoid CRLF mismatch
const normalizedContent = content.replace(/\r\n/g, '\n');

// Regex to capture the exact <section>...</section> card containing SMTP Outbound
const regex = /<section className="bg-gray-900\/40 border border-white\/5 rounded-\[3\.5rem\] p-12">[\s\S]*?<h3[^>]*>[\s\S]*?SMTP Outbound[\s\S]*?<\/section>/;

const replacementBlock = `<section className="bg-gray-900/40 border border-white/5 rounded-[3.5rem] p-12">
                   <h3 className="text-2xl font-black mb-10 flex items-center gap-4"><Mail className="text-blue-500" /> SMTP Outbound</h3>
                   <div className="grid grid-cols-2 gap-6">
                     <div className="col-span-2 space-y-2">
                        <label className="text-[10px] font-black text-gray-500 uppercase tracking-widest ml-1">SMTP Gateway / Host</label>
                        <input id="smtp-server" type="text" className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 px-6 font-bold text-gray-300 outline-none focus:border-blue-500 transition-all" defaultValue={settings.find(s => s.key === 'SMTP_SERVER')?.value || ''} />
                     </div>
                     <div className="space-y-2">
                        <label className="text-[10px] font-black text-gray-500 uppercase tracking-widest ml-1">Port</label>
                        <input id="smtp-port" type="text" className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 px-6 font-bold text-gray-300 outline-none focus:border-blue-500 transition-all" defaultValue={settings.find(s => s.key === 'SMTP_PORT')?.value || '587'} />
                     </div>
                     <div className="space-y-2">
                        <label className="text-[10px] font-black text-gray-500 uppercase tracking-widest ml-1">From / Sender Email</label>
                        <input id="smtp-from" type="text" className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 px-6 font-bold text-gray-300 outline-none focus:border-blue-500 transition-all" defaultValue={settings.find(s => s.key === 'SMTP_FROM')?.value || ''} />
                     </div>
                     <div className="space-y-2">
                        <label className="text-[10px] font-black text-gray-500 uppercase tracking-widest ml-1">Username</label>
                        <input id="smtp-user" type="text" className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 px-6 font-bold text-gray-300 outline-none focus:border-blue-500 transition-all" defaultValue={settings.find(s => s.key === 'SMTP_USER')?.value || ''} />
                     </div>
                     <div className="space-y-2">
                        <label className="text-[10px] font-black text-gray-500 uppercase tracking-widest ml-1">Password</label>
                        <input id="smtp-pass" type="password" className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 px-6 font-bold text-gray-300 outline-none focus:border-blue-500 transition-all" defaultValue={settings.find(s => s.key === 'SMTP_PASS')?.value || ''} />
                     </div>
                     
                     <div className="col-span-2 grid grid-cols-2 gap-4 mt-2">
                       <button 
                         onClick={() => {
                           const server = (document.getElementById('smtp-server') as HTMLInputElement).value;
                           const port = (document.getElementById('smtp-port') as HTMLInputElement).value;
                           const from = (document.getElementById('smtp-from') as HTMLInputElement).value;
                           const user = (document.getElementById('smtp-user') as HTMLInputElement).value;
                           const pass = (document.getElementById('smtp-pass') as HTMLInputElement).value;
                           handleSaveSettings([
                             { key: 'SMTP_SERVER', value: server },
                             { key: 'SMTP_PORT', value: port },
                             { key: 'SMTP_FROM', value: from },
                             { key: 'SMTP_USER', value: user },
                             { key: 'SMTP_PASS', value: pass }
                           ]);
                         }}
                         className="py-4 bg-cyan-600 hover:bg-cyan-500 text-white rounded-2xl font-black uppercase tracking-widest text-xs transition-all flex items-center justify-center gap-2"
                       >
                         <Save size={16} /> Save Settings
                       </button>
                       <button onClick={handleTestEmail} className="py-4 bg-blue-500/10 text-blue-500 border border-blue-500/20 rounded-2xl font-black uppercase tracking-widest text-xs hover:bg-blue-500/20 transition-all">
                          Validate Mail Protocol
                       </button>
                     </div>
                   </div>
                </section>`;

if (regex.test(normalizedContent)) {
  const updatedContent = normalizedContent.replace(regex, replacementBlock);
  // Restore CRLF to avoid changing the file line encoding of the workspace
  const finalContent = updatedContent.replace(/\n/g, '\r\n');
  fs.writeFileSync(targetFilePath, finalContent, 'utf8');
  console.log('SUCCESS: SMTP form replaced and casted successfully in SuperAdminDashboard.tsx!');
} else {
  console.error('ERROR: Could not locate the target SMTP section!');
}
