import type { Mailer, MailMessage } from './mailer'

/** Collects messages in memory. Used by tests. */
export class MemoryMailer implements Mailer {
  readonly sent: MailMessage[] = []

  async send(message: MailMessage): Promise<void> {
    this.sent.push(message)
  }

  lastTo(email: string): MailMessage | undefined {
    return this.sent.filter((m) => m.to === email).at(-1)
  }

  clear() {
    this.sent.length = 0
  }
}
