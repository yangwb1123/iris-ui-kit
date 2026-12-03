// Core data domain, split out of the barrel to keep the base small.
export {
  createDataSource,
  createClientDataSource,
  createSyncClientDataSource,
  type DataSourceController,
  type AdvancedDataSourceController,
  type DataSourceConfig,
  type DataSourceState,
  type DataSourceQuery,
  type DataSourceMode,
  type DataSourceMutationDescriptor,
  type DataSourceMutationOutcome,
  type DataSourceMutationStatus,
  type DataSourceOutboxOptions,
  DataSourceMutationDeferredError,
  DataSourceMutationUndeliveredError,
  type MutateOptions as DataSourceMutateOptions,
  type RowMutateOptions,
} from './data-source'
export {
  createAsyncResource,
  type AsyncResource,
  type AsyncState,
  type AsyncStatus,
  type AsyncResourceConfig,
} from './async'
export {
  createPaginatedResource,
  type PaginatedResource,
  type AdvancedPaginatedResource,
  type PaginatedState,
  type PaginatedResourceConfig,
  type PaginationMode,
  type PageQuery,
  type PageResult,
} from './pagination'
export {
  createResourceController,
  createClientFetcher,
  type ResourceController,
  type ResourceControllerConfig,
  type ResourceState,
  type ResourceQuery,
  type MutateOptions,
} from './resource'
export {
  createRemoteTableSource,
  type RemoteTableSource,
  type RemoteTableSourceOptions,
  type RemoteTableSourceState,
  type RemoteTableParams,
} from './remote-table'
export * from './data-view-exports'
export { compareStates } from './state-compare'
