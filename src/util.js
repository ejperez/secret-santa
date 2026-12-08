export const renderAppContent = (content) => {
  const app = document.querySelector("#app");
  app.innerHTML = `
<div class="flex flex-col items-center justify-center min-h-screen text-center p-2">
  <div class="flex flex-col gap-4 bg-white/80 p-2 rounded-2xl shadow-md">
    ${content}
  </div>
</div>
`;
};
