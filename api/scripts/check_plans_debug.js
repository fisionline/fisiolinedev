
const fetch = require('node-fetch');
const fs = require('fs');

async function checkPlans() {
    try {
        const response = await fetch('http://localhost:3001/plans');
        const data = await response.json();
        fs.writeFileSync('plans_output.json', JSON.stringify(data, null, 2));
        console.log('Plans written to plans_output.json');
    } catch (error) {
        console.error('Error:', error);
    }
}

checkPlans();
