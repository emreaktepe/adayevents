// This file is used to provide type definitions for files that don't have their own.

// Allow importing .jsx files in .tsx files
declare module '*.jsx' {
  import { ComponentType } from 'react';
  const component: ComponentType<any>;
  export default component;
}
