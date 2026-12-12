import type { Transporter } from 'nodemailer'
import { describe, expect, it, vi } from 'vitest'
import { MemoryMailer } from './memory-mailer'
import { SmtpMailer } from './smtp-mailer'
import { magicLinkEmail } from './templates'

describe('magicLinkEmail', () => {
  it('contains the link in text and html', () => {
    const msg = magicLinkEmail('a@b.co', 'http://x/verify?token=abc&cb=/app', 15)
    expect(msg.to).toBe('a@b.co')
    expect(msg.subject).toMatch(/sign in/i)
    expect(msg.text).toContain('http://x/verify?token=abc&cb=/app')
    expect(msg.text).toContain('15 minutes')
    expect(msg.html).toContain('href="http://x/verify?token=abc&#38;cb=/app"')
  })

  it('escapes html in the url', () => {
    const msg = magicLinkEmail('a@b.co', 'http://x/"><script>', 5)
    expect(msg.html).not.toContain('<script>')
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
