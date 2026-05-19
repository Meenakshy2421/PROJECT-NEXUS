import axios from 'axios';
import fs from 'fs';

async function test() {
  const token = fs.readFileSync('token.txt', 'utf8').trim();
  console.log('Using token:', token.substring(0, 10) + '...' + token.slice(-10));
  
  try {
    const response = await axios.get('http://localhost:3001/api/devices', {
      headers: { Authorization: `Bearer ${token}` }
    });
    console.log('Response Status:', response.status);
    console.log('Response Data:', JSON.stringify(response.data, null, 2));
  } catch (error: any) {
    console.error('Request failed:', error.response?.data || error.message);
  }
}

test();
