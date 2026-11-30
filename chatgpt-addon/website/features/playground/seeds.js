/* Starting data for each live demo, written before the extension starts. */
(function () {
  'use strict';
  var D = window.EPG_DEMO;
  var hour = 3600 * 1000;
  var seeds = {
    chats: {
      folders: [
        { id: 'f1', name: 'Science', parentId: null, keywords: ['photosynthesis', 'cell', 'chemistry', 'physics'] },
        { id: 'f2', name: 'Physics', parentId: 'f1', keywords: ['newton'] },
        { id: 'f3', name: 'Languages', parentId: null, keywords: ['malayalam'] },
        { id: 'f4', name: 'Teaching', parentId: null, keywords: ['lesson'] }
      ],
      chatMeta: {
        'aaa-111': { title: 'Photosynthesis for Class 9', folderId: 'f1', tags: ['biology', 'exam'] },
        'bbb-222': { title: 'Newton\'s laws practice', folderId: 'f2', tags: ['exam'] },
        'ddd-444': { title: 'Malayalam essay: Onam', folderId: 'f3' },
        'ggg-777': { title: 'Lesson plan: fractions', folderId: 'f4', tags: ['class-6'] }
      }
    },
    tools: {
      usage: Array.from({ length: 37 }, function (_, i) { return { t: Date.now() - i * 4.4 * hour, m: i % 3 ? 'ChatGPT 5' : 'ChatGPT 5 Thinking' }; })
    }
  };
  D.seed(seeds[D.scene] || {});
})();
