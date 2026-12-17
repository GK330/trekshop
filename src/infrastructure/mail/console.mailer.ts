import type { Email, Mailer } from '../../shared/ports';

/** Mailer de développement : affiche l'email dans la console au lieu de l'envoyer. */
export class ConsoleMailer implements Mailer {
  async send(email: Email): Promise<void> {
    console.info(`[mail] à: ${email.to} | objet: ${email.subject}\n${email.body}\n`);
  }
}
