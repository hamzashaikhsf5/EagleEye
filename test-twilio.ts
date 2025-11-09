import { getTwilioClient, getTwilioFromPhoneNumber } from './server/twilio';

async function sendTestMessage() {
  try {
    console.log('Initializing Twilio client...');
    const client = await getTwilioClient();
    const fromNumber = await getTwilioFromPhoneNumber();
    
    console.log('Sending test message...');
    const message = await client.messages.create({
      body: 'this is a live test message',
      from: fromNumber,
      to: '+19297660541'
    });
    
    console.log('✓ Message sent successfully!');
    console.log('Message SID:', message.sid);
    console.log('Status:', message.status);
    console.log('To:', message.to);
    console.log('From:', message.from);
    
  } catch (error) {
    console.error('✗ Failed to send message:', error);
    process.exit(1);
  }
}

sendTestMessage();
