import {Config} from '@remotion/cli/config';

// Pakai Chromium headless yang sudah terpasang di mesin (unduhan browser Remotion diblokir jaringan).
Config.setBrowserExecutable('/opt/pw-browsers/chromium_headless_shell');
Config.setVideoImageFormat('jpeg');
Config.setConcurrency(4);
