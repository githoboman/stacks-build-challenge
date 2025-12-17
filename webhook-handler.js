import express from 'express';
import bodyParser from 'body-parser';

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware to parse JSON
app.use(bodyParser.json());

// Webhook endpoint for Hiro hooks
app.post('/webhook', (req, res) => {
  const event = req.body;

  console.log('Received Hiro webhook event:', JSON.stringify(event, null, 2));

  // Process the event based on type
  if (event.type === 'contract_call') {
    const { contract_call } = event;
    const contractId = contract_call.contract_id;
    const functionName = contract_call.function_name;

    if (contractId === 'ST9NSDHK5969YF6WJ2MRCVVAVTDENWBNTFJRVZ3E.streak-counter') {
      if (functionName === 'check-in') {
        console.log('User checked in! Streak updated.');
        // Here you could update a database, send notifications, etc.
      }
    }
  }

  // Respond to acknowledge receipt
  res.status(200).send('OK');
});

// Health check endpoint
app.get('/health', (req, res) => {
  res.status(200).send('Webhook handler is running');
});

app.listen(PORT, () => {
  console.log(`Webhook handler listening on port ${PORT}`);
});