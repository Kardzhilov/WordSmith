// Docsify Bestiary Plugin
// This plugin automatically loads and displays monster data in the docs

(function() {
  
  // Function to load and display dynamic bestiary content
  function loadBestiaryData() {
    // This will be called when the bestiary page loads
    // You can extend this to fetch data from your API or regenerate on-demand
    console.log('Bestiary plugin loaded');
  }
  
  // Install plugin
  function install(hook, vm) {
    // Hook into docsify lifecycle
    hook.beforeEach(function(content, next) {
      // You can modify content here if needed
      next(content);
    });
    
    hook.doneEach(function() {
      // Called after each page is loaded
      if (vm.route.path.includes('bestiary')) {
        loadBestiaryData();
      }
    });
  }
  
  // Add to docsify plugins
  if (typeof $docsify !== 'undefined') {
    $docsify.plugins = [].concat($docsify.plugins || [], install);
  }

})();
