// Never transmit or delete an old trip. The app accepts the original JSON.
(() => {
  let raw;
  try { raw = localStorage.getItem('emberline.campaign.v1') || localStorage.getItem('emberline.campaign.v1.backup'); } catch { return; }
  if (!raw) return;
  const area = document.getElementById('save');
  area.value = raw;
  document.getElementById('carry').hidden = false;
  document.getElementById('copy').onclick = async () => {
    const note = document.getElementById('message');
    try { await navigator.clipboard.writeText(raw); note.textContent = '已複製，請存到自己的記事本。'; }
    catch { area.focus(); area.select(); note.textContent = '請長按已選取的文字，點「複製」。'; }
  };
})();
