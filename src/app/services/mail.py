"""Sends letters through the SMTP server of the settings."""

import smtplib
import ssl
from email.message import EmailMessage
from email.utils import formataddr, formatdate, make_msgid

from app.config import Settings
from app.services.letters import Letter

TIMEOUT = 15  # seconds


class MailError(Exception):
    pass


def send(settings: Settings, to: str, letter: Letter) -> None:
    sender = settings.mail_sender
    message = EmailMessage()
    message["Subject"] = letter.subject
    message["From"] = formataddr(("MedRisk", sender))
    message["To"] = to
    message["Date"] = formatdate()
    message["Message-ID"] = make_msgid(domain=sender.rpartition("@")[2])
    message["Auto-Submitted"] = "auto-generated"
    message.set_content(letter.text)
    message.add_alternative(letter.html, subtype="html")
    try:
        with connect(settings) as server:
            if settings.smtp_user:
                server.login(settings.smtp_user, settings.smtp_password.get_secret_value())
            server.send_message(message)
    except OSError as error:  # includes every SMTPException
        # Only the kind of the error: its text can contain the address.
        code = getattr(error, "smtp_code", "")
        raise MailError(f"{type(error).__name__} {code}".strip()) from error


def connect(settings: Settings) -> smtplib.SMTP:
    address = (settings.smtp_host, settings.smtp_port)
    if settings.smtp_security == "tls":
        return smtplib.SMTP_SSL(*address, timeout=TIMEOUT, context=ssl.create_default_context())
    server = smtplib.SMTP(*address, timeout=TIMEOUT)
    if settings.smtp_security == "starttls":
        try:
            server.starttls(context=ssl.create_default_context())
        except OSError:
            server.close()
            raise
    return server
