const axios = require('axios');
const logger = require('../utils/logger');

const EVOLUTION_URL = process.env.EVOLUTION_API_URL || 'http://evolution:8080';
const EVOLUTION_KEY = process.env.EVOLUTION_API_KEY || '123456';
const INSTANCE = process.env.EVOLUTION_INSTANCE || 'barbershop';

// Formata número para o padrão do WhatsApp (apenas dígitos + 55)
const formatPhone = (phone) => {
  if (!phone) return null;
  const digits = phone.replace(/\D/g, '');
  // Se já tem DDI 55
  if (digits.startsWith('55') && digits.length >= 12) return digits;
  // Adiciona DDI Brasil
  return `55${digits}`;
};

// Envia mensagem de texto via Evolution API
const sendMessage = async (phone, message, instanceName = INSTANCE) => {
  const number = formatPhone(phone);
  if (!number) {
    logger.warn('[WhatsApp] Número inválido ou ausente:', phone);
    return null;
  }

  try {
    const response = await axios.post(
      `${EVOLUTION_URL}/message/sendText/${instanceName}`,
      {
        number,
        text: message,
      },
      {
        headers: {
          apikey: EVOLUTION_KEY,
          'Content-Type': 'application/json',
        },
        timeout: 10000,
      }
    );
    logger.info(`[WhatsApp] Mensagem enviada para ${number}`);
    return response.data;
  } catch (err) {
    logger.error(`[WhatsApp] Erro ao enviar para ${number}:`, err?.response?.data || err.message);
    return null;
  }
};

// Formata data/hora para exibição amigável
const formatDateTime = (datetime) => {
  const date = new Date(datetime);
  return date.toLocaleString('pt-BR', {
    timeZone: 'America/Sao_Paulo',
    weekday: 'long',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

// ─── MENSAGENS ────────────────────────────────────────────────────────────────

// 1. Confirmação de agendamento para o CLIENTE
exports.sendAppointmentConfirmationToClient = async (phone, appt) => {
  const message =
    `✅ *Agendamento confirmado!*\n\n` +
    `Olá, *${appt.client_name}*! Seu agendamento foi confirmado.\n\n` +
    `💈 *Barbearia:* ${appt.barbershop_name}\n` +
    `✂️ *Serviço:* ${appt.service_name}\n` +
    `👤 *Barbeiro:* ${appt.barber_name}\n` +
    `📅 *Data/Hora:* ${formatDateTime(appt.start_datetime)}\n` +
    `💰 *Valor:* R$ ${Number(appt.price).toFixed(2)}\n\n` +
    `Para cancelar, entre em contato com a barbearia.`;

  return sendMessage(phone, message, appt.instance_name || INSTANCE);
};

// 2. Notificação de novo agendamento para o BARBEIRO
exports.sendNewAppointmentToBarbershop = async (phone, appt) => {
  const message =
    `🔔 *Novo agendamento recebido!*\n\n` +
    `👤 *Cliente:* ${appt.client_name}\n` +
    `✂️ *Serviço:* ${appt.service_name}\n` +
    `📅 *Data/Hora:* ${formatDateTime(appt.start_datetime)}\n` +
    `💰 *Valor:* R$ ${Number(appt.price).toFixed(2)}\n\n` +
    `Acesse o painel para mais detalhes.`;

  return sendMessage(phone, message, appt.instance_name || INSTANCE);
};

// 3. Cancelamento para o CLIENTE
exports.sendAppointmentCancelledToClient = async (phone, appt) => {
  const message =
    `❌ *Agendamento cancelado*\n\n` +
    `Olá, *${appt.client_name}*! Seu agendamento foi cancelado.\n\n` +
    `✂️ *Serviço:* ${appt.service_name}\n` +
    `📅 *Data/Hora:* ${formatDateTime(appt.start_datetime)}\n\n` +
    `Entre em contato com a barbearia para reagendar.`;

  return sendMessage(phone, message, appt.instance_name || INSTANCE);
};

// 4. Lembrete 24h antes para o CLIENTE
exports.sendReminder24h = async (phone, appt) => {
  const message =
    `⏰ *Lembrete de agendamento!*\n\n` +
    `Olá, *${appt.client_name}*! Você tem um agendamento *amanhã*.\n\n` +
    `💈 *Barbearia:* ${appt.barbershop_name}\n` +
    `✂️ *Serviço:* ${appt.service_name}\n` +
    `👤 *Barbeiro:* ${appt.barber_name}\n` +
    `📅 *Data/Hora:* ${formatDateTime(appt.start_datetime)}\n\n` +
    `Até lá! 💈`;

  return sendMessage(phone, message, appt.instance_name || INSTANCE);
};

// 5. Lembrete 1h antes para o CLIENTE
exports.sendReminder1h = async (phone, appt) => {
  const message =
    `⏰ *Seu agendamento é em 1 hora!*\n\n` +
    `Olá, *${appt.client_name}*! Não esqueça:\n\n` +
    `💈 *Barbearia:* ${appt.barbershop_name}\n` +
    `✂️ *Serviço:* ${appt.service_name}\n` +
    `📅 *Horário:* ${formatDateTime(appt.start_datetime)}\n\n` +
    `Te esperamos! 💈`;

  return sendMessage(phone, message, appt.instance_name || INSTANCE);
};

// ─── INSTÂNCIA (para o SaaS multi-tenant) ────────────────────────────────────

// Cria instância para uma barbearia
exports.createInstance = async (instanceName) => {
  try {
    const response = await axios.post(
      `${EVOLUTION_URL}/instance/create`,
      {
        instanceName,
        integration: 'WHATSAPP-BAILEYS',
        qrcode: true,
      },
      {
        headers: {
          apikey: EVOLUTION_KEY,
          'Content-Type': 'application/json',
        },
      }
    );
    logger.info(`[WhatsApp] Instância criada: ${instanceName}`);
    return response.data;
  } catch (err) {
    logger.error(`[WhatsApp] Erro ao criar instância ${instanceName}:`, err?.response?.data || err.message);
    throw err;
  }
};

// Busca QR Code de uma instância
exports.getQRCode = async (instanceName) => {
  try {
    const response = await axios.get(
      `${EVOLUTION_URL}/instance/connect/${instanceName}`,
      {
        headers: { apikey: EVOLUTION_KEY },
      }
    );
    return response.data;
  } catch (err) {
    logger.error(`[WhatsApp] Erro ao buscar QR Code de ${instanceName}:`, err?.response?.data || err.message);
    throw err;
  }
};

// Verifica status de conexão de uma instância
exports.getInstanceStatus = async (instanceName) => {
  try {
    const response = await axios.get(
      `${EVOLUTION_URL}/instance/fetchInstances`,
      {
        headers: { apikey: EVOLUTION_KEY },
      }
    );
    const instances = Array.isArray(response.data) ? response.data : [response.data];
    const instance = instances.find((i) => i.name === instanceName);
    return instance?.connectionStatus || 'unknown';
  } catch (err) {
    logger.error(`[WhatsApp] Erro ao verificar status de ${instanceName}:`, err?.response?.data || err.message);
    return 'error';
  }
};

// Deleta instância
exports.deleteInstance = async (instanceName) => {
  try {
    await axios.delete(
      `${EVOLUTION_URL}/instance/delete/${instanceName}`,
      {
        headers: { apikey: EVOLUTION_KEY },
      }
    );
    logger.info(`[WhatsApp] Instância deletada: ${instanceName}`);
  } catch (err) {
    logger.error(`[WhatsApp] Erro ao deletar instância ${instanceName}:`, err?.response?.data || err.message);
    throw err;
  }
};