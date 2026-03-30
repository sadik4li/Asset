async function test() {
  try {
    const res = await fetch('https://msfmieuejonswhvjieyu.supabase.co/rest/v1/assets', {
      headers: {
        'apikey': 'sb_publishable_GPsjW-1Zrsy9Wtg69nFRwA_IjYpJrYn',
        'Authorization': 'Bearer sb_publishable_GPsjW-1Zrsy9Wtg69nFRwA_IjYpJrYn',
        'Content-Type': 'application/json'
      }
    });
    console.log(res.status);
    const data = await res.text();
    console.log(data);
  } catch (e) {
    console.error(e);
  }
}
test();
