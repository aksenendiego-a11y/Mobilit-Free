// @vitest-environment happy-dom
import React, { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import InviteGate from './InviteGate.jsx'

globalThis.IS_REACT_ACT_ENVIRONMENT = true

// Local mode (no VITE_INVITE_API_URL in tests): the gate must behave as in
// 1.5.8, except the old "Sou o administrador" button is now the admin login
// entry, and requesting access stays available.
describe('InviteGate (local)', () => {
  let host, root
  beforeEach(() => {
    localStorage.clear()
    host = document.createElement('div')
    document.body.append(host)
    root = createRoot(host)
  })
  afterEach(async () => { await act(async () => root.unmount()); host.remove() })

  it('mostra código, solicitar acesso e login de administrador — sem "Sou o administrador"', async () => {
    await act(async () => root.render(<InviteGate onUnlock={vi.fn()} />))
    expect(host.textContent).toContain('Código de acesso')
    expect(host.textContent).toContain('Solicitar acesso pelo WhatsApp')
    expect(host.textContent).toContain('Solicitar acesso por e-mail')
    expect(host.textContent).toContain('Entrar como administrador')
    expect(host.textContent).not.toContain('Sou o administrador')
    expect(host.textContent).toContain('Sem servidor nesta versão')
  })

  it('código desconhecido neste aparelho não desbloqueia', async () => {
    const onUnlock = vi.fn()
    await act(async () => root.render(<InviteGate onUnlock={onUnlock} />))
    const input = host.querySelector('input')
    await act(async () => {
      Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set.call(input, 'FM-ABCD-2345')
      input.dispatchEvent(new Event('input', { bubbles: true }))
    })
    const enter = [...host.querySelectorAll('button')].find(b => b.textContent === 'Entrar')
    await act(async () => { enter.click(); await new Promise(r => setTimeout(r, 50)) })
    expect(onUnlock).not.toHaveBeenCalled()
    expect(host.textContent).toContain('não reconhecido neste aparelho')
  })
})
