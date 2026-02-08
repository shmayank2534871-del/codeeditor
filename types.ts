
export enum FileType {
  HTML = 'html',
  CSS = 'css',
  JS = 'js',
  PHP = 'php',
  SQL = 'sql',
}

export interface WebFile {
  name: string;
  type: FileType;
  content: string;
}

export interface Project {
  id: string;
  name: string;
  prompt: string;
  files: WebFile[];
  lastModified: number;
}

export type ViewMode = 'preview' | 'code' | 'styles' | 'architecture';
