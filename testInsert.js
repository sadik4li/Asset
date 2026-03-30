async function testInsert() {
  try {
    const res = await fetch('https://msfmieuejonswhvjieyu.supabase.co/rest/v1/assets', {
      method: 'POST',
      headers: {
        'apikey': 'sb_publishable_GPsjW-1Zrsy9Wtg69nFRwA_IjYpJrYn',
        'Authorization': 'Bearer sb_publishable_GPsjW-1Zrsy9Wtg69nFRwA_IjYpJrYn',
        'Content-Type': 'application/json',
        'Prefer': 'return=representation'
      },
      body: JSON.stringify({
        asset_name: 'Test Asset',
        category: 'IT Equipment',
        location: 'Central Warehouse',
        status: 'Available',
        assigned_employee: ''
      })
    });
    console.log(res.status);
    const data = await res.text();
    console.log(data);
  } catch (e) {
    console.error(e);
  }
}
testInsert();
