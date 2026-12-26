import {
  CreateReportInput,
  Report,
  ReportFilters,
  ReportPageResult,
  ReportPagination,
  UpdateReportInput,
} from './report.interface';

export interface IReportRepository {
  list(filters?: ReportFilters, pagination?: ReportPagination): Promise<ReportPageResult>;
  getById(id: string): Promise<Report | null>;
  create(input: CreateReportInput): Promise<Report>;
  update(id: string, input: UpdateReportInput): Promise<Report>;
  delete(id: string): Promise<void>;
}
