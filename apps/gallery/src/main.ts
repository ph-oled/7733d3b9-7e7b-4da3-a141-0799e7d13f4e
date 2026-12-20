// Imported before every page (the Vite plugin picks up src/main.{ts,js}).
// Global setup goes here: translations, extra CSS, auth headers…

import { configure } from '@pholed/7733d3b9-7e7b-4da3-a141-0799e7d13f4e-kit';
import zhHant from '@pholed/7733d3b9-7e7b-4da3-a141-0799e7d13f4e-kit/messages/zh-Hant';

configure({ messages: zhHant });
