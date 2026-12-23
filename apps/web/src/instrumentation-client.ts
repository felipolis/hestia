import { config } from '@fortawesome/fontawesome-svg-core';

// Runs before anything else in the browser: globals.css already brings the styles of the icons, so
// no script writes them on the page a second time. The layout says the same to the server.
config.autoAddCss = false;
