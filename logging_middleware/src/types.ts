export type Stack = 'frontend' | 'backend';

export type Level = 'debug' | 'info' | 'warn' | 'error' | 'fatal';

export type FrontendPackage = 'api' | 'component' | 'hook' | 'page' | 'state' | 'style';

export type CommonPackage = 'auth' | 'config' | 'middleware' | 'utils';

export type BackendPackage = 'cache' | 'controller' | 'cron_job' | 'db' | 'domain' | 'handler' | 'repository' | 'route' | 'service';

export type PackageName = FrontendPackage | CommonPackage | BackendPackage;

export interface LogPayload {
  stack: Stack;
  level: Level;
  package: PackageName;
  message: string;
}

export interface LoggerConfig {
  accessToken?: string;
  baseUrl?: string;
}
