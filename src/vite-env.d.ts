/// <reference types="vite/client" />

declare module '*.zip?url&inline' {
  const data: string;
  export default data;
}
