import { supabase } from "./supabase";
import { renderAppContent } from "./util";

(async () => {
  const params = new URLSearchParams(window.location.search);
  const hash = params.get("hash");

  if (!hash) {
    renderAppContent(`
<section class="flex min-h-screen items-center justify-center">
  <h1 class="text-3xl font-bold">No hash parameter.</h1>
</section>
`);
    return;
  }

  const { data, error } = await supabase
    .from("draw_names_settings")
    .select("*")
    .or("key.eq.participants,key.eq.settings");

  if (error) {
    app.innerHTML(`<div>${JSON.stringify(error)}</div>`);
    return;
  }

  const matchedData = data
    .filter((item) => item.key === "participants")[0]
    .value.filter((item) => item.hash === hash);

  const settings = data.filter((item) => item.key === "settings");

  if (!matchedData.length || !settings) {
    renderAppContent(`
<section class="flex min-h-screen items-center justify-center">
  <h1 class="text-3xl font-bold">Invalid hash.</h1>
</section>
`);
    return;
  }

  renderAppContent(`  
  <h1 class="text-2xl font-bold">
    Hi, ${matchedData[0].giverName}!<br>    
  </h1>
  <p class="">You are <strong>${matchedData[0].recipientName}</strong>'s Secret Santa! 🎅</p>
  <p>The gift is worth ${settings[0].value.gift_value} and to be given on or before ${settings[0].value.gift_date}.</p>
  <p>Have a Merry Christmas and a Happy New Year!</p>
`);
})();
