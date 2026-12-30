import type { SidebarsConfig } from '@docusaurus/plugin-content-docs';

const sidebars: SidebarsConfig = {

  documentationSidebar: [
    'index',
    'installation',
    'app-performance-issues',
    {
      type: 'category',
      label: 'Controls',
      collapsed: true,
      items: [
        'controls/mediaplayer',
        'controls/messagebox',
        'controls/numericupdown',
        'controls/pdfviewer',
        'controls/richtexteditor',
      ],
    },
    {
      type: 'category',
      label: 'Platform-specific issues',
      collapsed: true,
      items: [
        'platform-specific-issues/android',
        'platform-specific-issues/macos',
        'platform-specific-issues/webassembly',
        'platform-specific-issues/windows'
      ],
    },
    {
      type: 'category',
      label: 'Tools',
      collapsed: true,
      items: [
        'tools/developer-tools'
      ],
    },
    {
      type: 'category',
      label: 'UI development',
      collapsed: true,
      items: [
        'ui-development/styles',
        'ui-development/themes'
      ],
    },
    'login-issues',
  ],
};

export default sidebars;
