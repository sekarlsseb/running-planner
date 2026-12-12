import type { Transporter } from 'nodemailer'
import { describe, expect, it, vi } from 'vitest'
import { MemoryMailer } from './memory-mailer'
import { SmtpMailer } from './smtp-mailer'
import {
  changeEmailConfirmationEmail,
  deleteAccountEmail,
  magicLinkEmail,
  verifyNewEmailEmail,
} from './templates'

describe('magicLinkEmail', () => {
  it('contains the link in text and html', () => {
    const msg = magicLinkEmail('a@b.co', 'http://x/verify?token=abc&cb=/app', '123456', 15)
    expect(msg.to).toBe('a@b.co')
    expect(msg.subject).toMatch(/sign in/i)
    expect(msg.text).toContain('http://x/verify?token=abc&cb=/app')
    expect(msg.text).toContain('15 minutes')
    expect(msg.html).toContain('href="http://x/verify?token=abc&#38;cb=/app"')
  })

  it('escapes html in the url', () => {
    const msg = magicLinkEmail('a@b.co', 'http://x/"><script>', '123456', 5)
    expect(msg.html).not.toContain('<script>')
  })

  it('contains the 6-digit code, grouped for reading, in text and html', () => {
    const msg = magicLinkEmail('a@b.co', 'http://x/verify?token=abc', '042917', 15)
    expect(msg.text).toContain('042 917')
    expect(msg.html).toContain('042 917')
    expect(msg.text).toMatch(/enter this code/i)
    // The link stays the first URL in the text version.
    expect(msg.text.match(/https?:\/\/\S+/)?.[0]).toBe('http://x/verify?token=abc')
  })
})

describe('account emails', () => {
  const url = 'http://x/verify?token=t&cb=/'

  it('asks the old address to approve an email change and names the new one', () => {
    const msg = changeEmailConfirmationEmail('old@b.co', 'new@b.co', url)
    expect(msg.to).toBe('old@b.co')
    expect(msg.subject).toMatch(/confirm/i)
    expect(msg.text).toContain('new@b.co')
    expect(msg.text).toContain(url)
    expect(msg.html).toContain('new@b.co')
  })

  it('sends a verification link to the new address', () => {
    const msg = verifyNewEmailEmail('new@b.co', url)
    expect(msg.to).toBe('new@b.co')
    expect(msg.subject).toMatch(/verify/i)
    expect(msg.text).toContain(url)
    expect(msg.html).toContain('href="http://x/verify?token=t&#38;cb=/"')
  })

  it('warns that account deletion cannot be undone', () => {
    const msg = deleteAccountEmail('a@b.co', url)
    expect(msg.subject).toMatch(/delet/i)
    expect(msg.text).toMatch(/cannot be undone/)
    expect(msg.text).toContain(url)
  })

  it('escapes user-controlled values in html', () => {
    const msg = changeEmailConfirmationEmail('a@b.co', '<b>x</b>@b.co', url)
    expect(msg.html).not.toContain('<b>x</b>')
  })
})

describe('SmtpMailer', () => {
  it('sends with the configured from address', async () => {
    const sendMail = vi.fn().mockResolvedValue({})
    const mailer = new SmtpMailer({ host: 'h', port: 1, secure: false, from: 'Me <me@x.co>' }, {
      sendMail,
    } as unknown as Transporter)
    await mailer.send({ to: 'a@b.co', subject: 's', text: 't', html: 'h' })
    expect(sendMail).toHaveBeenCalledWith({
      from: 'Me <me@x.co>',
      to: 'a@b.co',
      subject: 's',
      text: 't',
      html: 'h',
    })
  })

  it('creates a nodemailer transport when none is given', () => {
    expect(
      () => new SmtpMailer({ host: 'h', port: 1, secure: false, user: 'u', pass: 'p', from: 'f' }),
    ).not.toThrow()
  })
})

describe('MemoryMailer', () => {
  it('stores and finds the last message per recipient', async () => {
    const mailer = new MemoryMailer()
    await mailer.send({ to: 'a@b.co', subject: '1', text: '', html: '' })
    await mailer.send({ to: 'a@b.co', subject: '2', text: '', html: '' })
    expect(mailer.lastTo('a@b.co')?.subject).toBe('2')
    mailer.clear()
    expect(mailer.sent).toHaveLength(0)
  })
})
