import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { map, Observable, catchError, of, forkJoin } from 'rxjs';
import { EthErrorHandlingService } from '../../services/eth-error-handling.service';
import { GraphGndPlacesResponse, EthoramaAPIResponse, EthoramaPoi, EnrichedPoiAPIResponse, GraphSinglePoiAPIResponse, LobidAPIResponse } from '../../models/eth.model';

@Injectable({
  providedIn: 'root'
})
export class EthGeoRefService {

  private readonly graphUrlPois = 'https://daas.library.ethz.ch/rib/v3/graph/pois';
  private readonly graphUrlGnd = 'https://daas.library.ethz.ch/rib/v3/graph/places-by-gnd-list';
  private readonly ethoramaPoisUrl = 'https://daas.library.ethz.ch/rib/v3/places/ethorama/pois?pageSize=100&details=false';
  private readonly lobidUrl = 'https://daas.library.ethz.ch/rib/v3/places/lobid/gnds';
  
  constructor(
    private httpClient: HttpClient,
    private ethErrorHandlingService: EthErrorHandlingService
  ){}

  // https://daas.library.ethz.ch/rib/v3/places/lobid/gnds?gnds=4066337-1,117561940,4759171-7
  getPlacesFromLobid(gnds: string): Observable<LobidAPIResponse> {
    return this.httpClient.get<LobidAPIResponse>(`${this.lobidUrl}?gnds=${gnds.split(',').map(encodeURIComponent).join(',')}`);
  }

  // https://daas.library.ethz.ch/rib/v3/places/ethorama/pois?pageSize=100&details=false&docId=990004111940205503
  getPlacesFromETHorama(docId: string): Observable<EthoramaAPIResponse> {
    return this.httpClient.get<EthoramaAPIResponse>(`${this.ethoramaPoisUrl}&docId=${encodeURIComponent(docId)}`);
  }
  

  // https://daas.library.ethz.ch/rib/v3/graph/places?gnd=4018272-1
  getGndPlacesFromGraph(gnds: string): Observable<GraphGndPlacesResponse> {
    const url = `${this.graphUrlGnd}?gnd=${gnds.split(',').map(encodeURIComponent).join(',')}`;
    return this.httpClient.get<GraphGndPlacesResponse>(url);
  }  

  // enrich ETHorama Poi by Geodata Graph
  // https://daas.library.ethz.ch/rib/v3/graph/pois/2awJViV5HONdrpBWHFHX
  enrichPOIs(pois: EthoramaPoi[]): Observable<EnrichedPoiAPIResponse[]> {
    if (!pois || pois.length === 0) {
      return of([]);
    }    

    const enrichedPois$ = pois.map(poi =>
      this.httpClient.get<GraphSinglePoiAPIResponse>(`${this.graphUrlPois}/${encodeURIComponent(poi.id)}`).pipe(
        map(response => {
          const feature = response?.features?.[0]?.properties;
          const enriched: EnrichedPoiAPIResponse = {
            id: poi.id,
            thumbnail: poi.thumbnail,
            qid: feature?.qid,
            lccn: feature?.lccn,
            gnd: feature?.gnd,
            name: feature?.name_de,
            descriptionWikidata: feature?.descriptionWikidata
          };
          return enriched;
        }),
        catchError(error => {
          this.ethErrorHandlingService.logError(error, 'EthGeoRefService.enrichPOIs()');
          const fallback: EnrichedPoiAPIResponse = {
            id: poi.id,
            thumbnail: poi.thumbnail,
            qid: '',
            name: '',
            descriptionWikidata: ''
          };
          return of(fallback);
        })
      )
    );
    return forkJoin(enrichedPois$);
  }
  
}