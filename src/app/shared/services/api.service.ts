import { mapGenealogy } from './models/network-genealogy';
import { Injectable } from '@angular/core';
import { HttpService } from './http.service';
import { environment } from '@env/environment';
import { defer, Observable } from 'rxjs';
import { finalize, map, shareReplay, tap } from 'rxjs/operators';
import { AuthenticationService } from './authentication.service';
import { removeSessionLocalAll, stringFormat } from '@shared/utilities/functions';
import { IResponse, IResponsePaginationModel } from './interfaces/response.interface';
import { AuthModel, PointsUsersResponse, UserModel } from './models/user.interface';
import { HttpHeaders, HttpParams } from '@angular/common/http';
import { PackModel } from './models/packs.interface';
import { IProductModel } from './models/product.interface';
import { IProductPaymentOrder } from './models/product-payment-order.interface';
import { throwError } from 'rxjs';

export interface FreeActivationDirect {
  id: number;
  uuid: string;
  name: string;
  qualifies: boolean;
}

export interface FreeActivationProgress {
  applies: boolean;
  period: string;
  required_directs: number;
  qualified_directs: number;
  remaining_directs: number;
  eligible: boolean;
  high_activation: { minimum_points: number; minimum_amount: number; minimum_products: number };
  directs: FreeActivationDirect[];
}

@Injectable({
  providedIn: 'root'
})
export class ApiService {

  private API:string = "/api/v1";
  private readonly pendingAuth = new Map<string, Observable<IResponse<UserModel>>>();

  constructor(
    private httpService: HttpService,
    private authenticationService: AuthenticationService
  ) {

  }

  public postAuthentication( command: any ): Observable<IResponse<AuthModel>>{
    removeSessionLocalAll();
    return this.httpService.post<IResponse<AuthModel>>( '/login' , command).pipe(tap( res => res ));
  }

  public postAuthenticationRegister( command: any ): Observable<IResponse<AuthModel>>{
    removeSessionLocalAll();
    return this.httpService.post<IResponse<AuthModel>>( '/auth/register' , command).pipe(tap( res => res ));
  }

  public putAuthenticationUpdate( command: any ): Observable<IResponse<any>>{
    return this.httpService.put<IResponse<any>>( '/auth/update' , command).pipe(tap( res => res ));
  }

  public postAuthenticationAvatar( command: any ): Observable<IResponse<any>>{
    let options = { contentType: false, mimeType: 'multiplart/form-data' };
    return this.httpService.post<IResponse<any>>( '/auth/update/avatar' , command , options).pipe(tap( res => res ));
  }

  public getAuthenticationUser(): Observable<IResponse< UserModel >>{
    return defer(() => {
      const token = this.authenticationService.currentUserValue && this.authenticationService.currentTokenValue;
      if (!token) return this.httpService.get<IResponse<UserModel>>('/auth');

      const pending = this.pendingAuth.get(token);
      if (pending) return pending;

      const request = this.httpService.get<IResponse<UserModel>>('/auth').pipe(
        finalize(() => this.pendingAuth.delete(token)),
        shareReplay({ bufferSize: 1, refCount: true })
      );
      this.pendingAuth.set(token, request);
      return request;
    });
  }

  public getFreeActivationProgress(): Observable<IResponse<FreeActivationProgress>> {
    return this.httpService.get<IResponse<FreeActivationProgress>>('/activation/free-progress');
  }

  public getPlansSearch(parameters: any = {}): Observable<IResponse< Array<PackModel> >>{
    let url = stringFormat(  '/pack/search');
    let httpParams = new HttpParams({
      fromObject: parameters
    });
    return this.httpService.get<IResponse< Array<PackModel> >>(url, { params: httpParams}).pipe(tap( res => res ));
  }

  public postPaymentCreate( command: any ): Observable<IResponse<any>>{
    // let options = { contentType: false, mimeType: 'multiplart/form-data' };
    return this.httpService.post<IResponse<any>>( '/payment/flow' , command ).pipe(tap( res => res ));
  }

  public getPointList(parameters: any = {}): Observable<IResponse< Array<any> >>{
    let url = stringFormat(  '/points/list' );
    let httpParams = new HttpParams({
      fromObject: parameters
    });
    return this.httpService.get<IResponse< Array<any> >>(url, { params: httpParams}).pipe(tap( res => res ));
  }

  public getPointListUser(parameters: any = {}): Observable<IResponse<PointsUsersResponse>>{
    let url = stringFormat(  '/points/users' );
    let httpParams = new HttpParams({
      fromObject: parameters
    });
    return this.httpService.get<IResponse<PointsUsersResponse>>(url, { params: httpParams}).pipe(tap( res => res ));
  }

  public getOptionsSearch(parameters: any = {}): Observable<IResponse< Array<any> >>{
    let url = stringFormat(  '/option/search');
    let httpParams = new HttpParams({
      fromObject: parameters
    });
    return this.httpService.get<IResponse< Array<any> >>(url, { params: httpParams}).pipe(tap( res => res ));
  }


  public postPaymentCreateIzipay( command: any ): Observable<IResponse<any>>{

    return this.httpService.post<IResponse<any>>( '/payment/izipay/create' , command ).pipe(tap( res => res ));
  }

  public postPaymentConfirmIzipay( command: any ): Observable<IResponse<any>>{

    return this.httpService.post<IResponse<any>>( '/payment/izipay/confirm' , command ).pipe(tap( res => res ));
  }

  public postPaymentCreateOffline( command: any ): Observable<IResponse<any>>{
    // let options = { contentType: false, mimeType: 'multiplart/form-data' };
    return this.httpService.post<IResponse<any>>( '/payment/cash-pre' , command ).pipe(tap( res => res ));
  }
  

  public postPaymentConfirmOffline( command: any): Observable<IResponse<any>>{
    // let options = { contentType: false, mimeType: 'multiplart/form-data' };
    return this.httpService.post<IResponse<any>>( '/payment/cash-confirm' , command ).pipe(tap( res => res ));
  }

  public postValidateCode(command: {code: string}, uuid: string): Observable<IResponse<{validation: string; recovery_token: string; expires_in: number}>> {
    // let options = { contentType: false, mimeType: 'multiplart/form-data' };
    return this.httpService.postWithHttpError<IResponse<{validation: string; recovery_token: string; expires_in: number}>>( '/auth/validate-code/' + encodeURIComponent(uuid) , command );
  }

  public postRecoverPassword( command: any ): Observable<IResponse<any>>{
    // let options = { contentType: false, mimeType: 'multiplart/form-data' };
    return this.httpService.postWithHttpError<IResponse<any>>( '/auth/recover-password' , command );
  }

  public postResetPassword(command: {validation: string; recovery_token: string; password: string; password_confirmation: string}): Observable<IResponse<any>> {
    return this.httpService.postWithHttpError<IResponse<any>>('/auth/reset-password', command);
  }

  public getUsersFindAll(parameters: any = {}): Observable< IResponse< IResponsePaginationModel< Array<UserModel> >> >{
    let url = stringFormat(  '/users/find-all');
    let httpParams = new HttpParams({
      fromObject: parameters
    });
    return this.httpService.get< IResponse<IResponsePaginationModel< Array<UserModel> >>>(url, { params: httpParams}).pipe(tap( res => res ));
  }

  public getUsersSearch(parameters: any = {}): Observable< IResponse< Array<UserModel >> >{
    let url = stringFormat(  '/auth/search');
    let httpParams = new HttpParams({
      fromObject: parameters
    });
    return this.httpService.get< IResponse<Array<UserModel >>>(url, { params: httpParams}).pipe(tap( res => res ));
  }

  public getProducts(): Observable<IResponse<Array<IProductModel>>> {
    return this.httpService.get<IResponse<Array<IProductModel>>>('/product').pipe(tap(res => res));
  }

  public getProductById(productId: string): Observable<IResponse<IProductModel>> {
    return this.httpService.get<IResponse<IProductModel>>(`/product/${encodeURIComponent(productId)}`).pipe(tap(res => res));
  }

  public createProduct(command: FormData): Observable<IResponse<IProductModel>> {
    return this.httpService.post<IResponse<IProductModel>>('/product', command).pipe(tap(res => res));
  }

  public updateProduct(productId: string, command: any): Observable<IResponse<IProductModel>> {
    return this.httpService.put<IResponse<IProductModel>>(`/product/${encodeURIComponent(productId)}`, command).pipe(tap(res => res));
  }

  public updateProductWithImage(productId: string, command: FormData): Observable<IResponse<IProductModel>> {
    return this.httpService.post<IResponse<IProductModel>>(`/product/${encodeURIComponent(productId)}`, command).pipe(tap(res => res));
  }

  public updateProductStatus(productId: string, state: boolean): Observable<IResponse<IProductModel>> {
    return this.httpService.put<IResponse<IProductModel>>(`/product/${encodeURIComponent(productId)}/status`, { state }).pipe(tap(res => res));
  }

  public deleteProduct(productId: string): Observable<IResponse<any>> {
      return this.httpService.deleteWithHttpError<IResponse<any>>(`/product/${encodeURIComponent(productId)}`).pipe(tap(res => res));
  }

  public postProductPaymentOffline( command: any ): Observable<IResponse<any>>{

    return this.httpService.post<IResponse<any>>( '/product/payment/offline' , command ).pipe(tap( res => res ));
  }

  public getProductPaymnetFindAll(parameters: any = {}): Observable<IResponse< IResponsePaginationModel<Array<IProductPaymentOrder>> >>{
    let url = stringFormat( '/product/payment/find-all');
    let httpParams = new HttpParams({
      fromObject: parameters
    });
    return this.httpService.get<IResponse< IResponsePaginationModel<Array<IProductPaymentOrder>> >>(url, { params: httpParams}).pipe(tap( res => res ));
  }

  public getProductPaymnetDetailFindAll(parameters: any = {}): Observable<IResponse< IResponsePaginationModel<Array<any>> >>{
    let url = stringFormat( '/product/payment-detail/find-all');
    let httpParams = new HttpParams({
      fromObject: parameters
    });
    return this.httpService.get<IResponse< IResponsePaginationModel<Array<any>> >>(url, { params: httpParams}).pipe(tap( res => res ));
  }

  public getProductPaymnetSearch(parameters: any = {}): Observable<IResponse< Array<IProductPaymentOrder> >>{
    let url = stringFormat( '/product/payment/search');
    let httpParams = new HttpParams({
      fromObject: parameters
    });
    return this.httpService.get<IResponse< Array<IProductPaymentOrder> >>(url, { params: httpParams}).pipe(tap( res => res ));
  }

  public postUserModify( command: any ): Observable<IResponse<any>>{

    return this.httpService.post<IResponse<any>>( '/users/modify' , command ).pipe(tap( res => res ));
  }

  public postProductPaymentCreateFlow( command: any ): Observable<IResponse<any>>{
    // let options = { contentType: false, mimeType: 'multiplart/form-data' };
    return this.httpService.post<IResponse<any>>( '/product/payment/flow' , command ).pipe(tap( res => res ));
  }

  public postProductPaymentCreateIzipay( command: any ): Observable<IResponse<any>>{
    // let options = { contentType: false, mimeType: 'multiplart/form-data' };
    return this.httpService.post<IResponse<any>>( '/product/payment/izipay-create' , command ).pipe(tap( res => res ));
  }

  public postProductPaymentConfirmIzizpay( command: any ): Observable<IResponse<any>>{
    // let options = { contentType: false, mimeType: 'multiplart/form-data' };
    return this.httpService.post<IResponse<any>>( '/product/payment/izipay-confirm' , command ).pipe(tap( res => res ));
  }

  public postProductPaymentChangeState( command: any ): Observable<IResponse<any>>{
    // let options = { contentType: false, mimeType: 'multiplart/form-data' };
    return this.httpService.post<IResponse<any>>( '/product/payment/change-state' , command ).pipe(tap( res => res ));
  }

  public getProductPaymnetPoints(parameters: any = {}): Observable<IResponse< Array<any> >>{
    let url = stringFormat( '/product/payment/points');
    let httpParams = new HttpParams({
      fromObject: parameters
    });
    return this.httpService.get<IResponse< Array<any> >>(url, { params: httpParams}).pipe(tap( res => res ));
  }

  public postUsercodeResetPoint( command: any ): Observable<IResponse<any>>{
    // let options = { contentType: false, mimeType: 'multiplart/form-data' };
    return this.httpService.post<IResponse<any>>( '/users/reset' , command ).pipe(tap( res => res ));
  }

  public postUsercodeDesactive( command: any ): Observable<IResponse<any>>{
    // let options = { contentType: false, mimeType: 'multiplart/form-data' };
    return this.httpService.post<IResponse<any>>( '/users/desactive' , command ).pipe(tap( res => res ));
  }

  public getPublicSponsorVerify(code: string): Observable<IResponse<any>> {
    const httpParams = new HttpParams({
      fromObject: { code }
    });
    return this.httpService.get<IResponse<any>>('/auth/sponsor-verify', { params: httpParams }).pipe(tap(res => res));
  }

  public deleteUser(userCode: string): Observable<IResponse<any>> {
    return this.httpService.delete<IResponse<any>>(`/users/${encodeURIComponent(userCode)}`).pipe(tap(res => res));
  }

  public deleteUserNetwork(userCode: string): Observable<IResponse<any>> {
    return this.httpService.delete<IResponse<any>>(`/users/${encodeURIComponent(userCode)}/network`).pipe(tap(res => res));
  }

  public getUserReactivationStatus(userCode: string): Observable<IResponse<any>> {
    return this.httpService.get<IResponse<any>>(`/users/reactivation-status/${encodeURIComponent(userCode)}`).pipe(tap(res => res));
  }

  public deactivateInitialActivation(command: {
    userCode: string;
    category: 'product' | 'service';
  }): Observable<IResponse<any>> {
    return this.httpService.postWithHttpError<IResponse<any>>(
      '/users/deactivate-initial-activation',
      command
    ).pipe(tap(res => res));
  }

  public getUserReactivationProducts(userCode: string, category: 'product' | 'service'): Observable<IResponse<any>> {
    const params = new HttpParams().set('category', category);
    return this.httpService.get<IResponse<any>>(`/users/reactivation-products/${encodeURIComponent(userCode)}`, { params }).pipe(tap(res => res));
  }

  public postUsercodeActiveResidual( command: any ): Observable<IResponse<any>>{
    // let options = { contentType: false, mimeType: 'multiplart/form-data' };
    return this.httpService.post<IResponse<any>>( '/users/active-residual' , command ).pipe(tap( res => res ));
  }

  public getNetworkMember(uuid: string): Observable<UserModel> {
    return this.httpService.getWithHttpError<any>('/admin/network/genealogy/' + encodeURIComponent(uuid)).pipe(map(r => mapGenealogy(r, uuid)));
  }
  public getNetworkRoot(): Observable<{ uuid: string; name: string }> {
    return this.httpService.getWithHttpError<any>('/admin/network/root');
  }
  public getNetworkAccounts(page: number): Observable<any> {
    return this.httpService.getWithHttpError<any>('/admin/network/genealogy?perPage=100&page=' + page);
  }
  public getNetworkMoveStatus(): Observable<{ confirmation_enabled: boolean; mode: string }> {
    return this.httpService.getWithHttpError<any>('/admin/network/moves/status');
  }
  /** Laravel remains authoritative and validates every confirmation. */
  public confirmNetworkMove(command: { userCode: string; newSponsorCode: string }): Observable<any> {
    return this.httpService.postWithHttpError<any>('/admin/network/moves/confirm', command);
  }

  public postUserPdfFinance( command: any ): Observable<IResponse<any>>{
    // let options = { contentType: false, mimeType: 'multiplart/form-data' };
    return this.httpService.post<IResponse<any>>( '/users/pdf-finance' , command ).pipe(tap( res => res ));
  }

   public postUserExcelFinance( command: any ): Observable<IResponse<any>>{
    // let options = { contentType: false, mimeType: 'multiplart/form-data' };
    return this.httpService.post<IResponse<any>>( '/users/excel-finance' , command ).pipe(tap( res => res ));
  }

  public postCurrentMonthExcelFinance(month: number, year: number): Observable<IResponse<any>> {
    const httpParams = new HttpParams({
      fromObject: {
        month: month.toString(),
        year: year.toString()
      }
    });

    // Se envían también en el query string para distinguir este reporte en
    // tiempo real del archivo histórico almacenado por el cierre anterior.
    return this.httpService.post<IResponse<any>>(
      '/users/excel-finance',
      {},
      { params: httpParams, headers: new HttpHeaders({ Accept: 'application/json' }) }
    ).pipe(tap(res => res));
  }

  public postUserPdfProfile( command: any ): Observable<IResponse<any>>{
    // let options = { contentType: false, mimeType: 'multiplart/form-data' };
    return this.httpService.post<IResponse<any>>( '/users/pdf-profile' , command ).pipe(tap( res => res ));
  }


  public getUserCashFlow(parameters: any = {}): Observable<IResponse< any >>{
    let url = stringFormat(  '/users/cash-flow' );
    let httpParams = new HttpParams({
      fromObject: parameters
    });
    return this.httpService.get<IResponse< any >>(url, { params: httpParams}).pipe(tap( res => res ));
  }

  public getUsersPaymnetFindAll(parameters: any = {}): Observable<IResponse< IResponsePaginationModel<Array<any>> >>{
    let url = stringFormat( '/users/payments/find-all');
    let httpParams = new HttpParams({
      fromObject: parameters
    });
    return this.httpService.get<IResponse< IResponsePaginationModel<Array<any>> >>(url, { params: httpParams}).pipe(tap( res => res ));
  }

  public postGenerateLinkInvited( command: any ): Observable<IResponse<any>>{
    // let options = { contentType: false, mimeType: 'multiplart/form-data' };
    return this.httpService.post<IResponse<any>>( '/users/generate-invited' , command ).pipe(tap( res => res ));
  }

  public postInvitedEmail( command: any ): Observable<IResponse<any>>{
    // let options = { contentType: false, mimeType: 'multiplart/form-data' };
    return this.httpService.post<IResponse<any>>( '/users/invited-email' , command ).pipe(tap( res => res ));
  }

  public postInvitedEmailVerify( command: any ): Observable<IResponse<any>>{
    // let options = { contentType: false, mimeType: 'multiplart/form-data' };
    return this.httpService.post<IResponse<any>>( '/users/invited-verify' , command ).pipe(tap( res => res ));
  }

  public postInvitedEmailConfirm( command: any ): Observable<IResponse<any>>{
    // let options = { contentType: false, mimeType: 'multiplart/form-data' };
    return this.httpService.post<IResponse<any>>( '/users/invited-confirm' , command ).pipe(tap( res => res ));
  }

  public getInvitedUsers(parameters: any = {}): Observable<IResponse< any >>{
    let url = stringFormat(  '/users/invited-user' );
    let httpParams = new HttpParams({
      fromObject: parameters
    });
    return this.httpService.get<IResponse< any >>(url, { params: httpParams}).pipe(tap( res => res ));
  }

  public postInvitedRemoved( command: any ): Observable<IResponse<any>>{
    // let options = { contentType: false, mimeType: 'multiplart/form-data' };
    return this.httpService.post<IResponse<any>>( '/users/invited-removed' , command ).pipe(tap( res => res ));
  }

  public postRequestPatrocinioGenerate( command: any ): Observable<IResponse<any>>{
    return this.httpService.postWithHttpError<IResponse<any>>( '/users/request-patrocinio/generate' , command ).pipe(tap( res => res ));
  }

  public getRequestPatrocinioBalance(parameters: any = {}): Observable<IResponse<any>> {
    const httpParams = new HttpParams({ fromObject: parameters });
    return this.httpService.get<IResponse<any>>('/users/request-patrocinio/balance', { params: httpParams }).pipe(tap(res => res));
  }
  
  public getRequestPatrocinioFindAll(parameters: any = {}): Observable<IResponse< any >>{
    let url = stringFormat(  '/users/request-patrocinio/find-all' );
    let httpParams = new HttpParams({
      fromObject: parameters
    });
    return this.httpService.get<IResponse< any >>(url, { params: httpParams}).pipe(tap( res => res ));
  }

  public getUsersPaymnetSearch(parameters: any = {}): Observable<IResponse< Array<any> >>{
    let url = stringFormat( '/users/payments/search');
    let httpParams = new HttpParams({
      fromObject: parameters
    });
    return this.httpService.get<IResponse< Array<any> >>(url, { params: httpParams}).pipe(tap( res => res ));
  }

  public postRequestPatrocinioApproved( command: any ): Observable<IResponse<any>>{
    return this.httpService.postWithHttpError<IResponse<any>>( '/users/request-patrocinio/approve' , command ).pipe(tap( res => res ));
  }

  public getRequestPatrocinioDownload(parameters: any = {}): Observable<IResponse< any >>{
    let url = stringFormat( '/users/request-patrocinio/download');
    let httpParams = new HttpParams({
      fromObject: parameters
    });
    return this.httpService.get<IResponse< any >>(url, { params: httpParams}).pipe(tap( res => res ));
  }


  public postUserCreate( command: any ): Observable<IResponse<any>>{
    // let options = { contentType: false, mimeType: 'multiplart/form-data' };
    return this.httpService.post<IResponse<any>>( '/users/create-user' , command ).pipe(tap( res => res ));
  }

  public postPaymentProductCreateOffline( command: any ): Observable<IResponse<any>>{
    let options = { contentType: false, mimeType: 'multiplart/form-data' };
    return this.httpService.post<IResponse<any>>( '/payment-product/cash-pre' , command , options).pipe(tap( res => res ));
  }

  public postPaymentProductConfirmOffline( command: any): Observable<IResponse<any>>{
    // let options = { contentType: false, mimeType: 'multiplart/form-data' };
    return this.httpService.post<IResponse<any>>( '/payment-product/cash-confirm' , command ).pipe(tap( res => res ));
  }

  // 🔥 NUEVO MÉTODO: Obtiene un usuario específico por su código (uuid) usando el endpoint find-all
  public getUserByCode(code: string): Observable<IResponse< IResponsePaginationModel< Array<UserModel> >>> {
    let url = stringFormat('/users/find-all');
    let httpParams = new HttpParams({
      fromObject: { code: code, limit: 1, page: 1 }
    });
    return this.httpService.get<IResponse< IResponsePaginationModel< Array<UserModel> >>>(url, { params: httpParams }).pipe(tap(res => res));
  }

  public getCommissionSummary(month: number, year: number): Observable<IResponse<any>> {
    const httpParams = new HttpParams({
      fromObject: {
        month: month.toString(),
        year: year.toString()
      }
    });
    return this.httpService.get<IResponse<any>>('/users/commission-summary', { params: httpParams }).pipe(tap(res => res));
  }

    // 🔥 Este método ya existe en tu servicio
    public getUserById(id: number): Observable<IResponse<UserModel>> {
      return this.httpService.get<IResponse<UserModel>>(`/users/${id}`).pipe(tap(res => res));
    }
}
