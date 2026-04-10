const nodemailer = require('nodemailer');
const config = require('../config/app');
const logger = require('../utils/logger');

let transporter;

const getTransporter = () => {
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: config.email.host,
      port: config.email.port,
      secure: config.email.secure,
      auth: { user: config.email.user, pass: config.email.pass },
    });
  }
  return transporter;
};

const send = async ({ to, subject, html }) => {
  if (!config.email.host || !config.email.user) {
    logger.warn(`[Email] SMTP not configured - skipping email to ${to}: ${subject}`);
    return;
  }
  try {
    await getTransporter().sendMail({ from: config.email.from, to, subject, html });
    logger.info(`[Email] Sent to ${to}: ${subject}`);
  } catch (err) {
    logger.error(`[Email] Failed to send to ${to}:`, err.message);
  }
};

const baseTemplate = (content, title) => `
<!DOCTYPE html><html><head><meta charset="utf-8"><style>
  body{font-family:Arial,sans-serif;background:#f4f4f4;margin:0;padding:20px}
  .container{max-width:600px;margin:0 auto;background:#fff;border-radius:12px;overflow:hidden;box-shadow:0 2px 10px rgba(0,0,0,.1)}
  .header{background:#1a1a2e;padding:30px;text-align:center}
  .header h1{color:#f5a623;margin:0;font-size:24px;letter-spacing:2px}
  .body{padding:30px;color:#333;line-height:1.6}
  .btn{display:inline-block;background:#f5a623;color:#1a1a2e!important;padding:14px 30px;border-radius:8px;text-decoration:none;font-weight:bold;margin:20px 0}
  .footer{background:#f8f8f8;padding:20px;text-align:center;color:#999;font-size:12px;border-top:1px solid #eee}
  .info-box{background:#f8f9fa;border-left:4px solid #f5a623;padding:15px;border-radius:4px;margin:15px 0}
</style></head><body>
<div class="container">
  <div class="header"><h1>✂ BarberPro</h1></div>
  <div class="body">${content}</div>
  <div class="footer"><p>© ${new Date().getFullYear()} BarberPro SaaS. Todos os direitos reservados.</p></div>
</div></body></html>`;

exports.sendVerificationEmail = async (email, token, name) => {
  const url = `${config.frontendUrl}/verify-email/${token}`;
  await send({
    to: email, subject: 'Verifique seu e-mail - BarberPro',
    html: baseTemplate(`<h2>Olá, ${name}! 👋</h2><p>Obrigado por se cadastrar no BarberPro. Clique no botão abaixo para verificar seu e-mail:</p><a href="${url}" class="btn">Verificar E-mail</a><p>Este link expira em 24 horas.</p>`, 'Verificação de E-mail'),
  });
};

exports.sendPasswordResetEmail = async (email, token, name) => {
  const url = `${config.frontendUrl}/reset-password/${token}`;
  await send({
    to: email, subject: 'Redefinição de senha - BarberPro',
    html: baseTemplate(`<h2>Olá, ${name}!</h2><p>Recebemos uma solicitação para redefinir sua senha. Clique abaixo:</p><a href="${url}" class="btn">Redefinir Senha</a><p>Este link expira em 1 hora. Se não foi você, ignore este e-mail.</p>`, 'Redefinição de Senha'),
  });
};

exports.sendBarberInvite = async (email, token, name, tempPass) => {
  const url = `${config.frontendUrl}/verify-email/${token}`;
  await send({
    to: email, subject: 'Você foi convidado para o BarberPro!',
    html: baseTemplate(`<h2>Olá${name ? `, ${name}` : ''}! ✂️</h2><p>Você foi convidado para trabalhar em uma barbearia no BarberPro!</p><div class="info-box"><strong>Suas credenciais temporárias:</strong><br>E-mail: ${email}<br>Senha: ${tempPass}</div><a href="${url}" class="btn">Ativar Conta</a><p>Recomendamos trocar a senha após o primeiro acesso.</p>`, 'Convite Barbeiro'),
  });
};

exports.sendAppointmentConfirmation = async (email, name, appointment) => {
  const date = new Date(appointment.start_datetime).toLocaleString('pt-BR', { dateStyle: 'full', timeStyle: 'short' });
  await send({
    to: email, subject: `Agendamento confirmado - ${appointment.service_name}`,
    html: baseTemplate(`<h2>Agendamento confirmado! ✅</h2><p>Olá, ${name}! Seu agendamento foi confirmado com sucesso.</p><div class="info-box"><strong>Serviço:</strong> ${appointment.service_name}<br><strong>Barbeiro:</strong> ${appointment.barber_name}<br><strong>Data:</strong> ${date}<br><strong>Valor:</strong> R$ ${parseFloat(appointment.price).toFixed(2)}</div><p>Lembramos que cancelamentos devem ser feitos com pelo menos 2 horas de antecedência.</p>`, 'Confirmação'),
  });
};

exports.sendAppointmentReminder = async (email, name, appointment) => {
  const date = new Date(appointment.start_datetime).toLocaleString('pt-BR', { timeStyle: 'short' });
  await send({
    to: email, subject: `Lembrete: seu horário é amanhã às ${date}`,
    html: baseTemplate(`<h2>Lembrete de agendamento! 🔔</h2><p>Olá, ${name}! Lembramos que você tem um agendamento amanhã.</p><div class="info-box"><strong>Serviço:</strong> ${appointment.service_name}<br><strong>Horário:</strong> ${date}<br><strong>Local:</strong> ${appointment.barbershop_name}</div>`, 'Lembrete'),
  });
};

exports.sendBarbershopApproved = async (email, name, barbershopName) => {
  await send({
    to: email, subject: 'Sua barbearia foi aprovada! 🎉',
    html: baseTemplate(`<h2>Parabéns, ${name}! 🎉</h2><p>Sua barbearia <strong>${barbershopName}</strong> foi aprovada e está disponível na plataforma BarberPro!</p><a href="${config.frontendUrl}/dashboard" class="btn">Acessar Dashboard</a>`, 'Barbearia Aprovada'),
  });
};
