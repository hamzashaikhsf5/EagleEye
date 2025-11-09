async function debugTwilioConnection() {
  try {
    const hostname = process.env.REPLIT_CONNECTORS_HOSTNAME;
    const xReplitToken = process.env.REPL_IDENTITY 
      ? 'repl ' + process.env.REPL_IDENTITY 
      : process.env.WEB_REPL_RENEWAL 
      ? 'depl ' + process.env.WEB_REPL_RENEWAL 
      : null;

    console.log('Hostname:', hostname);
    console.log('Token present:', !!xReplitToken);

    if (!xReplitToken) {
      throw new Error('X_REPLIT_TOKEN not found');
    }

    const url = 'https://' + hostname + '/api/v2/connection?include_secrets=true&connector_names=twilio';
    console.log('Fetching from:', url);

    const response = await fetch(url, {
      headers: {
        'Accept': 'application/json',
        'X_REPLIT_TOKEN': xReplitToken
      }
    });

    console.log('Response status:', response.status);
    const data = await response.json();
    console.log('Response data:', JSON.stringify(data, null, 2));

    const connectionSettings = data.items?.[0];
    if (connectionSettings) {
      console.log('\nConnection settings found:');
      console.log('- Account SID present:', !!connectionSettings.settings?.account_sid);
      console.log('- API Key present:', !!connectionSettings.settings?.api_key);
      console.log('- API Key Secret present:', !!connectionSettings.settings?.api_key_secret);
      console.log('- Phone Number present:', !!connectionSettings.settings?.phone_number);
      
      if (connectionSettings.settings?.phone_number) {
        console.log('- Phone Number:', connectionSettings.settings.phone_number);
      }
    } else {
      console.log('No connection settings found');
    }

  } catch (error) {
    console.error('Error:', error);
  }
}

debugTwilioConnection();
