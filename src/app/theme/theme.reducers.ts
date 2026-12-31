import * as fromAuth from './reducers/auth.reducer';
import * as fromSys from './reducers/system.reducer';
import { Action, ActionReducer, ActionReducerMap, MetaReducer } from '@ngrx/store';

import { AppState as State } from './interfaces';
import { environment } from '../../environments/environment';


export const reducers: ActionReducerMap<State, Action<string>> = {
    [fromAuth.AuthFeatureKey]: fromAuth.reducer,
    [fromSys.SystemFeatureKey]: fromSys.reducer,
};

function debug(
  reducer: ActionReducer<any>
): ActionReducer<any> {
  return function (state, action) {
    console.log('state', state);
    console.log('action', action);

    return reducer(state, action);
  };
}

export const metaReducers: MetaReducer<any>[] = environment.production ? [] : [debug];