import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { EthLocationPageService } from './eth-location-page.service';
import { EthErrorHandlingService } from '../services/eth-error-handling.service';


describe('EthLocationPageService', () => {
  let service: EthLocationPageService;
  let httpMock: HttpTestingController;
  let errorHandlingSpy: jasmine.SpyObj<EthErrorHandlingService>;

  beforeEach(() => {
    errorHandlingSpy = jasmine.createSpyObj<EthErrorHandlingService>('EthErrorHandlingService', [
      'logError'
    ]);

    TestBed.configureTestingModule({
      providers: [
        EthLocationPageService,
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: EthErrorHandlingService, useValue: errorHandlingSpy }
      ]
    });

    service = TestBed.inject(EthLocationPageService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });


  it('requests ETHorama place by qid', () => {
    service.getPlaceFromETHorama('Q123').subscribe();

    const req = httpMock.expectOne('https://daas.library.ethz.ch/rib/v3/places/ethorama/pois?details=false&qId=Q123');
    expect(req.request.method).toBe('GET');
    expect(req.request.urlWithParams).not.toContain('apikey');
    req.flush({ items: [] });
  });


  it('requests topics from geo graph', () => {
    service.getTopicsFromGeoGraph('G1', 'Q1').subscribe();

    const req = httpMock.expectOne('https://daas.library.ethz.ch/rib/v3/graph/places?edges=false&qid=Q1&gnd=G1');
    expect(req.request.method).toBe('GET');
    expect(req.request.urlWithParams).not.toContain('apikey');
    req.flush({ features: [] });
  });


  it('requests maps from geo graph', () => {
    service.getMapsFromGeoGraph('47.3', '8.5').subscribe();

    const req = httpMock.expectOne('https://daas.library.ethz.ch/rib/v3/graph/maps?edges=true&lat=47.3&lon=8.5');
    expect(req.request.method).toBe('GET');
    expect(req.request.urlWithParams).not.toContain('apikey');
    req.flush({ features: [] });
  });


  it('requests wikidata place by qid', () => {
    service.getPlaceFromWikidata(undefined, 'Q72', 'de').subscribe();

    const req = httpMock.expectOne('https://daas.library.ethz.ch/rib/v3/places/Q72?lang=de');
    expect(req.request.method).toBe('GET');
    req.flush({ results: { bindings: [] } });
  });


  it('requests identifier for lccn', () => {
    service.getIdentifierForLccn('n79007751').subscribe();

    const req = httpMock.expectOne('https://daas.library.ethz.ch/rib/v3/places/lccn-identifier/n79007751');
    expect(req.request.method).toBe('GET');
    req.flush({ results: { bindings: [] } });
  });

  
  it('logs errors from getPlaceFromWikidata', () => {
    service.getPlaceFromWikidata('G1', undefined, 'de').subscribe({
      error: () => {
        // expected
      }
    });

    const req = httpMock.expectOne('https://daas.library.ethz.ch/rib/v3/places/gnd/G1?lang=de');
    req.flush('boom', { status: 500, statusText: 'Server Error' });

    expect(errorHandlingSpy.logError).toHaveBeenCalled();
  });


  it('logs errors from getPlaceFromETHorama', (done) => {
    errorHandlingSpy.logError.calls.reset();

    service.getPlaceFromETHorama('Q1').subscribe({
      error: () => {
        expect(errorHandlingSpy.logError).toHaveBeenCalled();
        done();
      }
    });

    const req = httpMock.expectOne('https://daas.library.ethz.ch/rib/v3/places/ethorama/pois?details=false&qId=Q1');
    req.flush('boom', { status: 500, statusText: 'Server Error' });
  });


  it('logs errors from getPoiFromGeoGraph', (done) => {
    errorHandlingSpy.logError.calls.reset();

    service.getPoiFromGeoGraph('G1', 'Q1').subscribe({
      error: () => {
        expect(errorHandlingSpy.logError).toHaveBeenCalled();
        done();
      }
    });

    const req = httpMock.expectOne('https://daas.library.ethz.ch/rib/v3/graph/pois?edges=true&qid=Q1&gnd=G1');
    req.flush('boom', { status: 500, statusText: 'Server Error' });
  });


  it('logs errors from getTopicsFromGeoGraph', (done) => {
    errorHandlingSpy.logError.calls.reset();

    service.getTopicsFromGeoGraph('G1', 'Q1').subscribe({
      error: () => {
        expect(errorHandlingSpy.logError).toHaveBeenCalled();
        done();
      }
    });

    const req = httpMock.expectOne('https://daas.library.ethz.ch/rib/v3/graph/places?edges=false&qid=Q1&gnd=G1');
    req.flush('boom', { status: 500, statusText: 'Server Error' });
  });


  it('logs errors from getMapsFromGeoGraph', (done) => {
    errorHandlingSpy.logError.calls.reset();

    service.getMapsFromGeoGraph('47.3', '8.5').subscribe({
      error: () => {
        expect(errorHandlingSpy.logError).toHaveBeenCalled();
        done();
      }
    });

    const req = httpMock.expectOne('https://daas.library.ethz.ch/rib/v3/graph/maps?edges=true&lat=47.3&lon=8.5');
    req.flush('boom', { status: 500, statusText: 'Server Error' });
  });


  it('logs errors from getIdentifierForLccn', (done) => {
    errorHandlingSpy.logError.calls.reset();

    service.getIdentifierForLccn('n123').subscribe({
      error: () => {
        expect(errorHandlingSpy.logError).toHaveBeenCalled();
        done();
      }
    });

    const req = httpMock.expectOne('https://daas.library.ethz.ch/rib/v3/places/lccn-identifier/n123');
    req.flush('boom', { status: 500, statusText: 'Server Error' });
  });
});
