import { drawNames } from "./drawer";
import { supabase } from "./supabase";
import { renderAppContent } from "./util";

(async () => {
  const renderLinks = (data) => {
    return `
<div class="p-2">
  ${data[0].value
    .map((item) => {
      const url = `${window.location.origin}?hash=${item.hash}`;
      return `<div>${item.giverName} - <a target="_blank" href="${url}">${url}</a></div>`;
    })
    .join("")}
</div>
`;
  };

  const { data, error } = await supabase
    .schema("draw_names")
    .from("settings")
    .select()
    .eq("key", "participants");

  let previousDraw = "";

  if (!error && data[0].value.length) {
    previousDraw = `<p>The current draw:</p>${renderLinks(data)}`;
  }

  renderAppContent(`
<form id="form" class="flex flex-col text-[20px] items-center gap-8">
  <section>
    <h1 class="text-3xl font-bold">
      Hello, Organizer!
    </h1>
  </section>
  <section>${previousDraw}</section>
  <section class="flex flex-col items-center w-full gap-2 border-2 border-white p-2">
    <p class="text-sm">Add 1 participant per line. Optionally add the comma-separated excluded names after the pipe "|" character.</p>
    <textarea name="names" rows="10" placeholder="Person A\nPerson B\nPerson C|Person A,Person B\nPerson D|Person C,Person B" class="bg-[#fff] w-full text-[20px]"></textarea>
    <button class="bg-black text-white py-2 px-8 cursor-pointer">Go!</button>
  </section>
</form>
`);

  document.querySelector("#form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const formData = new FormData(e.target);
    const dataObject = Object.fromEntries(formData.entries());
    const splittedNames = dataObject.names.split("\n");
    const cleanParticipantNames = splittedNames.map(
      (participant) => participant.split("|")[0],
    );
    const participantsWithExclusions = splittedNames.reduce((all, current) => {
      const [participant, exclusions] = current.split("|");

      if (exclusions) {
        const splittedExclusions = exclusions.split(",");

        if (splittedExclusions.length) {
          all[participant] = splittedExclusions;
        }
      }

      return all;
    }, {});

    if (splittedNames.length < 2) {
      alert("At least 2 participants are required.");
      return;
    }

    const drawedNames = drawNames(
      cleanParticipantNames,
      participantsWithExclusions,
    );

    const { data, error } = await supabase
      .schema("draw_names")
      .from("settings")
      .update({ value: drawedNames })
      .eq("key", "participants")
      .select();

    if (error) {
      renderAppContent(`<div>${JSON.stringify(error)}</div>`);
      return;
    }

    renderAppContent(`<section class="flex flex-col gap-4 text-[20px] items-center justify-center text-center">
    <h2 class="text-2xl font-bold">Here are the sharable links.</h2>
    ${renderLinks(data)}
    </section>`);
  });
})();
