/**
 * Page : Démo __NN__ · __TITRE__
 * __DESCRIPTION__
 */
(function () {
  'use strict';

PO.shell('__ID__');
const {$, $$, esc} = PO;

$('#play').addEventListener('click', async () => {
  // PO.sleep respecte le sélecteur de vitesse et prefers-reduced-motion
  await PO.sleep(400);
});

})();
