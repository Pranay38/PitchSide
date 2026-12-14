
  # Football Blog Platform MVP

  This is a code bundle for Football Blog Platform MVP. The original project is available at https://www.figma.com/design/XOjQ38iyRocBiiy1XUt0TW/Football-Blog-Platform-MVP.

  ## Running the code

  Run `npm i` to install the dependencies.

  Run `npm run dev` to start the development server.

  ## Live football data

  League tables, top scorers and fixtures come from football-data.org at request time
  (`src/app/lib/footballData.ts`, cached for 15 minutes). Set `FOOTBALL_DATA_KEY` in the
  environment; without it those sections are hidden rather than filled with placeholder data.
