import react from '@astrojs/react';
import starlight from '@astrojs/starlight';
import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://lunisolar.magic-cave.com',
  integrations: [
    starlight({
      title: 'lunisolar-picker',
      description:
        "React date pickers that let users enter Korean lunar dates, leap months and 30th days included, and store them in Temporal's calendar format.",
      customCss: ['./src/styles/docs.css'],
      editLink: { baseUrl: 'https://github.com/magic-cave/lunisolar-picker/edit/main/apps/docs/' },
      social: [{ icon: 'github', label: 'GitHub', href: 'https://github.com/magic-cave/lunisolar-picker' }],
      sidebar: [
        { label: 'Start here', items: ['getting-started', 'theming'] },
        {
          label: 'Pickers',
          items: [
            'pickers/date-picker',
            'pickers/date-time-picker',
            'pickers/date-range-picker',
            'pickers/month-picker',
            'pickers/wheel-date-picker',
            'pickers/wheel-time-picker',
            'pickers/time-picker',
          ],
        },
        {
          label: 'Parts',
          items: [
            'parts/calendar',
            'parts/date-field',
            'parts/date-time-field',
            'parts/wheel',
            'parts/time-field',
            'parts/popover-and-sheet',
          ],
        },
        {
          label: 'Guides',
          items: [
            'guides/customizing-pickers',
            'guides/lunar-calendar',
            'guides/lunar-birthdays',
            'guides/forms',
            'guides/nextjs',
            'guides/accessibility',
            'guides/migrating-from-react-day-picker',
          ],
        },
      ],
    }),
    react(),
  ],
});
