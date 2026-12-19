import React, {useEffect} from 'react';
import jsVectorMap from 'jsvectormap'
import './us-aea-en'
import 'jsvectormap/dist/jsvectormap.css'



const MapOne = () => {

  useEffect(() => {
    const mapOne = new jsVectorMap({
      selector: '#mapOne',
      map: 'us_aea_en',
      zoomButtons: true,

      regionStyle: {
        initial: {
          fill: '#C5D3CC',
        },
        hover: {
          fillOpacity: 1,
          fill: '#0F523C',
        },
      },
      regionLabelStyle: {
        initial: {
          fontFamily: 'Satoshi',
          fontWeight: 'semibold',
          fill: '#fff',
        },
        hover: {
          cursor: 'pointer',
        },
      },

      labels: {
        regions: {
          render(code) {
            return code.split('-')[1]
          },
        },
      },
    })
    return () => mapOne.destroy()
  }, []);

  return (
    <div className='col-span-12 rounded-sm border border-borda bg-superficie py-6 px-7.5 shadow-padrao dark:border-borda dark:bg-superficie xl:col-span-7'>
      <h4 className='mb-2 text-xl font-semibold text-texto dark:text-white'>
        Region labels
      </h4>
      <div id='mapOne' className='mapOne map-btn h-90'></div>
    </div>
  )
}

export default MapOne;
