import twilio from 'twilio';

let cachedCredentials: {
  accountSid: string;
  apiKey: string;
  apiKeySecret: string;
  phoneNumber: string;
  authToken: string | null;
} | null = null;

async function getCredentials() {
  // Return cached credentials if available
  if (cachedCredentials) {
    return cachedCredentials;
  }

  const hostname = process.env.REPLIT_CONNECTORS_HOSTNAME
  const xReplitToken = process.env.REPL_IDENTITY 
    ? 'repl ' + process.env.REPL_IDENTITY 
    : process.env.WEB_REPL_RENEWAL 
    ? 'depl ' + process.env.WEB_REPL_RENEWAL 
    : null;

  if (!xReplitToken) {
    throw new Error('X_REPLIT_TOKEN not found for repl/depl');
  }

  const connectionSettings = await fetch(
    'https://' + hostname + '/api/v2/connection?include_secrets=true&connector_names=twilio',
    {
      headers: {
        'Accept': 'application/json',
        'X_REPLIT_TOKEN': xReplitToken
      }
    }
  ).then(res => res.json()).then(data => data.items?.[0]);

  if (!connectionSettings || !connectionSettings.settings) {
    throw new Error('Twilio not connected');
  }

  const { account_sid, api_key, api_key_secret, phone_number } = connectionSettings.settings;

  if (!account_sid || !api_key || !api_key_secret) {
    throw new Error('Twilio credentials incomplete: missing account_sid, api_key, or api_key_secret');
  }

  if (!phone_number) {
    throw new Error('Twilio phone number not configured');
  }

  // Auth token from environment variable (required for webhook signature validation)
  // The Twilio connector uses API key auth but webhooks require the primary auth token
  const authToken = process.env.TWILIO_AUTH_TOKEN || null;

  // Cache credentials for subsequent calls
  cachedCredentials = {
    accountSid: account_sid,
    apiKey: api_key,
    apiKeySecret: api_key_secret,
    phoneNumber: phone_number,
    authToken: authToken
  };

  return cachedCredentials;
}

export async function getTwilioClient() {
  const { accountSid, apiKey, apiKeySecret } = await getCredentials();
  return twilio(apiKey, apiKeySecret, {
  accountSid: accountSid
  });
}

export async function getTwilioFromPhoneNumber() {
  const { phoneNumber } = await getCredentials();
  return phoneNumber;
}

export async function getTwilioAuthToken() {
  const credentials = await getCredentials();
  return credentials.authToken;
}
