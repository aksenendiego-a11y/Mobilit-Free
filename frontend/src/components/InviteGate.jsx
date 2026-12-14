import { useEffect, useState } from 'react'
import {
  loadInvite, saveInvite, hash, newCode, normalizeCode, codeStatus,
  INVITE_ONLINE, inviteUnlocked, onlineValidateCode, onlineAdminLogin,
  onlineAdminSession, onlineListInvites, onlineCreateInvite,
  onlineRevokeInvite, onlineReactivateInvite, onlineDeleteInvite, onlineAdminLogout,
} from '../lib/invite.js'

const box = { minHeight: '100dvh', background: 'linear-gradient(160deg,#050d1f,#071521 55%,#0a2e35)', color: '#eaf6f6', padding: '28px 20px', fontFamily: 'Sora,system-ui,sans-serif' }
const card = { maxWidth: 430, margin: '0 auto', background: 'rgba(10,25,47,.92)', border: '1px solid rgba(45,212,191,.35)', borderRadius: 24, padding: 24 }
const input = { width: '100%', boxSizing: 'border-box', padding: '14px 16px', borderRadius: 14, border: '1px solid #1e3a5f', background: '#081426', color: '#fff', fontSize: 16, margin: '8px 0' }
const btn = { width: '100%', padding: '14px 16px', borderRadius: 14, border: 0, background: 'linear-gradient(90deg,#14b8a6,#a3e635)', color: '#04121f', fontWeight: 800, fontSize: 16, marginTop: 10 }
const ghost = { ...btn, background: 'transparent', color: '#5eead4', border: '1px solid rgba(94,234,212,.5)' }

export { inviteUnlocked }

const ERRORS = {
  revoked: 'Este código foi revogado. Fale com o Diego para receber um novo.',
  expired: 'Este código venceu. Fale com o Diego para receber um novo.',
  invalid: 'Código não reconhecido. Confira e tente de novo.',
  device_limit: 'Este código já está em uso no limite de aparelhos. Fale com o Diego.',
  network: 'Sem conexão com o servidor de convites. A primeira validação precisa de internet; tente de novo conectado.',
  invalid_credentials: 'Usuário ou senha de administrador incorretos.',
  rate_limited: 'Muitas tentativas. Aguarde alguns minutos e tente de novo.',
  unauthorized: 'Sessão de administrador vencida. Entre de novo.',
}

export default function InviteGate({ onUnlock }) {
  const [mode, setMode] = useState('code')
  const [code, setCode] = useState('')
  const [name, setName] = useState('')
  const [user, setUser] = useState('')
  const [pass, setPass] = useState('')
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)
  const [generated, setGenerated] = useState('')
  const [onlineInvites, setOnlineInvites] = useState(null)
  const [, force] = useState(0)
  const s = loadInvite()
  const firstUse = !s.adminHash
  const onlineAdmin = INVITE_ONLINE ? onlineAdminSession(s) : null
  const isAdmin = INVITE_ONLINE ? !!onlineAdmin : s.session === 'admin' && s.adminHash

  const refreshOnline = async () => {
    const r = await onlineListInvites()
    if (r.ok) setOnlineInvites(r.invites)
    else { setMsg(ERRORS[r.error] || 'Não foi possível carregar os convites.'); force(x => x + 1) }
  }
  useEffect(() => {
    if (INVITE_ONLINE && mode === 'admin' && onlineAdmin && onlineInvites === null) refreshOnline()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, !!onlineAdmin])

  const enterCode = async () => {
    if (INVITE_ONLINE) {
      setBusy(true); setMsg('')
      const r = await onlineValidateCode(code)
      setBusy(false)
      if (!r.ok) return setMsg(ERRORS[r.error] || ERRORS.invalid)
      return onUnlock()
    }
    const h = await hash(normalizeCode(code))
    const inv = (s.invites || []).find(i => i.hash === h)
    const st = codeStatus(inv)
    if (st !== 'ok') return setMsg(st === 'revoked' ? 'Este código foi revogado.' : st === 'expired' ? 'Este código venceu.' : 'Código não reconhecido neste aparelho.')
    saveInvite({ ...s, session: h }); onUnlock()
  }

  const adminEnter = async () => {
    if (INVITE_ONLINE) {
      setBusy(true); setMsg('')
      const r = await onlineAdminLogin(user, pass)
      setBusy(false)
      if (!r.ok) return setMsg(ERRORS[r.error] || ERRORS.invalid_credentials)
      setPass(''); setOnlineInvites(null); force(x => x + 1)
      return
    }
    if (pass.length < 6) return setMsg('Use uma senha de pelo menos 6 caracteres.')
    const h = await hash('admin:' + pass)
    if (firstUse) { saveInvite({ ...s, adminHash: h, session: 'admin', invites: s.invites || [] }); setMsg('Administrador criado neste aparelho. Agora gere códigos de convite.'); force(x => x + 1); return }
    if (h !== s.adminHash) return setMsg('Senha de administrador incorreta.')
    saveInvite({ ...s, session: 'admin' }); force(x => x + 1)
  }

  const generate = async days => {
    if (INVITE_ONLINE) {
      setBusy(true); setMsg('')
      const r = await onlineCreateInvite({ name: name.trim() || 'Convidado', days })
      setBusy(false)
      if (!r.ok) return setMsg(ERRORS[r.error] || 'Não foi possível gerar o código.')
      setGenerated(r.code)
      return refreshOnline()
    }
    const c = newCode(); const h = await hash(c)
    const inv = { hash: h, name: name.trim() || 'Convidado', created: Date.now(), expires: days ? Date.now() + days * 864e5 : null, revoked: false }
    saveInvite({ ...loadInvite(), invites: [...(loadInvite().invites || []), inv] })
    setGenerated(c); force(x => x + 1)
  }

  const toggleLocal = i => { const cur = loadInvite(); cur.invites[i].revoked = !cur.invites[i].revoked; saveInvite(cur); force(x => x + 1) }
  const onlineAction = async fn => {
    setBusy(true); setMsg('')
    const r = await fn()
    setBusy(false)
    if (!r.ok) { setMsg(ERRORS[r.error] || 'Não foi possível concluir.'); force(x => x + 1); return }
    refreshOnline()
  }
  const requestText = encodeURIComponent(`Olá, Diego! Sou ${name.trim() || '...'}. Quero solicitar acesso ao Free Mobility.`)

  return <div style={box}><div style={card}>
    <h1 style={{ margin: '0 0 4px', fontSize: 30 }}>Free Mobility</h1>
    <p style={{ color: '#a7f3d0', marginTop: 0 }}>Acesso por convite</p>
    {mode === 'code' && <>
      <label>Código de acesso<input style={input} value={code} onChange={e => setCode(e.target.value)} placeholder="FM-XXXX-XXXX" autoCapitalize="characters" /></label>
      <button style={btn} disabled={busy} onClick={enterCode}>{busy ? 'Validando…' : 'Entrar'}</button>
      <label>Seu nome para solicitar acesso<input style={input} value={name} onChange={e => setName(e.target.value)} placeholder="Nome" /></label>
      <a href={`https://wa.me/?text=${requestText}`} target="_blank" rel="noreferrer"><button style={ghost}>Solicitar acesso pelo WhatsApp</button></a>
      <a href={`mailto:?subject=${encodeURIComponent('Acesso ao Free Mobility')}&body=${requestText}`}><button style={ghost}>Solicitar acesso por e-mail</button></a>
      <button style={ghost} onClick={() => { setMsg(''); setMode('admin') }}>Entrar como administrador</button>
    </>}
    {mode === 'admin' && !isAdmin && <>
      <p>{INVITE_ONLINE
        ? 'Entre com o usuário e a senha de administrador do servidor.'
        : firstUse ? 'Primeiro uso: defina a senha do administrador neste aparelho.' : 'Entre com a senha do administrador.'}</p>
      {INVITE_ONLINE && <input style={input} value={user} onChange={e => setUser(e.target.value)} placeholder="Usuário do administrador" autoCapitalize="none" autoComplete="username" />}
      <input style={input} type="password" value={pass} onChange={e => setPass(e.target.value)} placeholder="Senha do administrador" autoComplete="current-password" />
      <button style={btn} disabled={busy} onClick={adminEnter}>{busy ? 'Entrando…' : !INVITE_ONLINE && firstUse ? 'Criar administrador' : 'Entrar como administrador'}</button>
      <button style={ghost} onClick={() => { setMsg(''); setMode('code') }}>Voltar</button>
    </>}
    {mode === 'admin' && isAdmin && <>
      <h2>Painel de convites</h2>
      <input style={input} value={name} onChange={e => setName(e.target.value)} placeholder="Nome da pessoa" />
      <button style={btn} disabled={busy} onClick={() => generate(30)}>Gerar código · 30 dias</button>
      <button style={ghost} disabled={busy} onClick={() => generate(90)}>Gerar código · 90 dias</button>
      <button style={ghost} disabled={busy} onClick={() => generate(0)}>Gerar código · sem validade</button>
      {generated && <p style={{ fontSize: 20, fontWeight: 800 }}>Código: {generated}<br /><small style={{ fontWeight: 400 }}>{INVITE_ONLINE
        ? 'Copie e envie agora: ele só aparece desta vez e vale em qualquer aparelho, até 3 aparelhos por código.'
        : 'Copie e envie agora. Ele vale nesta instalação; a validação online é o próximo passo.'}</small></p>}
      {!INVITE_ONLINE && (s.invites || []).map((inv, i) => <p key={inv.hash}>{inv.name} · {codeStatus(inv) === 'ok' ? 'ativo' : codeStatus(inv)} <button onClick={() => toggleLocal(i)}>{inv.revoked ? 'Reativar' : 'Revogar'}</button></p>)}
      {INVITE_ONLINE && onlineInvites === null && <p>Carregando convites…</p>}
      {INVITE_ONLINE && (onlineInvites || []).map(inv => <p key={inv.id}>
        {inv.name} · {inv.status === 'ok' ? 'ativo' : inv.status === 'revoked' ? 'revogado' : 'vencido'} · {inv.devices}/{inv.maxDevices} aparelhos
        {inv.expiresAt ? ` · vence ${new Date(inv.expiresAt).toLocaleDateString('pt-BR')}` : ''}
        {' '}{inv.status === 'revoked'
          ? <button disabled={busy} onClick={() => onlineAction(() => onlineReactivateInvite(inv.id, 90))}>Reativar +90 dias</button>
          : <button disabled={busy} onClick={() => onlineAction(() => onlineRevokeInvite(inv.id))}>Revogar</button>}
        {' '}<button disabled={busy} onClick={() => onlineAction(() => onlineDeleteInvite(inv.id))}>Excluir</button>
      </p>)}
      <button style={btn} onClick={onUnlock}>Abrir o aplicativo</button>
      {INVITE_ONLINE && <button style={ghost} onClick={async () => { await onlineAdminLogout(); setOnlineInvites(null); setMode('code'); force(x => x + 1) }}>Sair do administrador</button>}
    </>}
    {msg && <p role="alert">{msg}</p>}
    <p style={{ color: '#94a3b8', fontSize: 13 }}>{INVITE_ONLINE
      ? 'Códigos são validados no servidor e guardados só como resumo criptográfico. Depois de validado, o aparelho funciona offline por até 7 dias sem nova validação.'
      : 'Sem servidor nesta versão: códigos e senha ficam só neste aparelho, guardados como resumo criptográfico.'}</p>
  </div></div>
}
