import { useState } from 'react'
import { loadInvite, saveInvite, hash, newCode, normalizeCode, codeStatus } from '../lib/invite.js'

const box = { minHeight: '100dvh', background: 'linear-gradient(160deg,#050d1f,#071521 55%,#0a2e35)', color: '#eaf6f6', padding: '28px 20px', fontFamily: 'Sora,system-ui,sans-serif' }
const card = { maxWidth: 430, margin: '0 auto', background: 'rgba(10,25,47,.92)', border: '1px solid rgba(45,212,191,.35)', borderRadius: 24, padding: 24 }
const input = { width: '100%', boxSizing: 'border-box', padding: '14px 16px', borderRadius: 14, border: '1px solid #1e3a5f', background: '#081426', color: '#fff', fontSize: 16, margin: '8px 0' }
const btn = { width: '100%', padding: '14px 16px', borderRadius: 14, border: 0, background: 'linear-gradient(90deg,#14b8a6,#a3e635)', color: '#04121f', fontWeight: 800, fontSize: 16, marginTop: 10 }
const ghost = { ...btn, background: 'transparent', color: '#5eead4', border: '1px solid rgba(94,234,212,.5)' }

export function inviteUnlocked() {
  const s = loadInvite()
  if (!s.session) return false
  if (s.session === 'admin') return !!s.adminHash
  const inv = (s.invites || []).find(i => i.hash === s.session)
  return codeStatus(inv) === 'ok'
}

export default function InviteGate({ onUnlock }) {
  const [mode, setMode] = useState('code')
  const [code, setCode] = useState('')
  const [name, setName] = useState('')
  const [pass, setPass] = useState('')
  const [msg, setMsg] = useState('')
  const [generated, setGenerated] = useState('')
  const [, force] = useState(0)
  const s = loadInvite()
  const firstUse = !s.adminHash

  const enterCode = async () => {
    const h = await hash(normalizeCode(code))
    const inv = (s.invites || []).find(i => i.hash === h)
    const st = codeStatus(inv)
    if (st !== 'ok') return setMsg(st === 'revoked' ? 'Este código foi revogado.' : st === 'expired' ? 'Este código venceu.' : 'Código não reconhecido neste aparelho.')
    saveInvite({ ...s, session: h }); onUnlock()
  }
  const adminEnter = async () => {
    if (pass.length < 6) return setMsg('Use uma senha de pelo menos 6 caracteres.')
    const h = await hash('admin:' + pass)
    if (firstUse) { saveInvite({ ...s, adminHash: h, session: 'admin', invites: s.invites || [] }); setMsg('Administrador criado neste aparelho. Agora gere códigos de convite.'); force(x => x + 1); return }
    if (h !== s.adminHash) return setMsg('Senha de administrador incorreta.')
    saveInvite({ ...s, session: 'admin' }); force(x => x + 1)
  }
  const generate = async days => {
    const c = newCode(); const h = await hash(c)
    const inv = { hash: h, name: name.trim() || 'Convidado', created: Date.now(), expires: days ? Date.now() + days * 864e5 : null, revoked: false }
    saveInvite({ ...loadInvite(), invites: [...(loadInvite().invites || []), inv] })
    setGenerated(c); force(x => x + 1)
  }
  const toggle = i => { const cur = loadInvite(); cur.invites[i].revoked = !cur.invites[i].revoked; saveInvite(cur); force(x => x + 1) }
  const requestText = encodeURIComponent(`Olá, Diego! Sou ${name.trim() || '...'}. Quero solicitar acesso ao Free Mobility.`)
  const isAdmin = s.session === 'admin' && s.adminHash

  return <div style={box}><div style={card}>
    <h1 style={{ margin: '0 0 4px', fontSize: 30 }}>Free Mobility</h1>
    <p style={{ color: '#a7f3d0', marginTop: 0 }}>Acesso por convite</p>
    {mode === 'code' && <>
      <label>Código de acesso<input style={input} value={code} onChange={e => setCode(e.target.value)} placeholder="FM-XXXX-XXXX" autoCapitalize="characters" /></label>
      <button style={btn} onClick={enterCode}>Entrar</button>
      <label>Seu nome para solicitar acesso<input style={input} value={name} onChange={e => setName(e.target.value)} placeholder="Nome" /></label>
      <a href={`https://wa.me/?text=${requestText}`} target="_blank" rel="noreferrer"><button style={ghost}>Solicitar acesso pelo WhatsApp</button></a>
      <a href={`mailto:?subject=${encodeURIComponent('Acesso ao Free Mobility')}&body=${requestText}`}><button style={ghost}>Solicitar acesso por e-mail</button></a>
      <button style={ghost} onClick={() => setMode('admin')}>Sou o administrador</button>
    </>}
    {mode === 'admin' && !isAdmin && <>
      <p>{firstUse ? 'Primeiro uso: defina a senha do administrador neste aparelho.' : 'Entre com a senha do administrador.'}</p>
      <input style={input} type="password" value={pass} onChange={e => setPass(e.target.value)} placeholder="Senha do administrador" />
      <button style={btn} onClick={adminEnter}>{firstUse ? 'Criar administrador' : 'Entrar como administrador'}</button>
      <button style={ghost} onClick={() => setMode('code')}>Voltar</button>
    </>}
    {mode === 'admin' && isAdmin && <>
      <h2>Painel de convites</h2>
      <input style={input} value={name} onChange={e => setName(e.target.value)} placeholder="Nome da pessoa" />
      <button style={btn} onClick={() => generate(30)}>Gerar código · 30 dias</button>
      <button style={ghost} onClick={() => generate(90)}>Gerar código · 90 dias</button>
      <button style={ghost} onClick={() => generate(0)}>Gerar código · sem validade</button>
      {generated && <p style={{ fontSize: 20, fontWeight: 800 }}>Código: {generated}<br /><small style={{ fontWeight: 400 }}>Copie e envie agora. Ele vale nesta instalação; a validação online é o próximo passo.</small></p>}
      {(s.invites || []).map((inv, i) => <p key={inv.hash}>{inv.name} · {codeStatus(inv) === 'ok' ? 'ativo' : codeStatus(inv)} <button onClick={() => toggle(i)}>{inv.revoked ? 'Reativar' : 'Revogar'}</button></p>)}
      <button style={btn} onClick={onUnlock}>Abrir o aplicativo</button>
    </>}
    {msg && <p role="alert">{msg}</p>}
    <p style={{ color: '#94a3b8', fontSize: 13 }}>Sem servidor nesta versão: códigos e senha ficam só neste aparelho, guardados como resumo criptográfico.</p>
  </div></div>
}
