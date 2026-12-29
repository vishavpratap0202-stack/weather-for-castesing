import { useEffect, useState } from 'react'

const weatherInfo = (code) => {
  if (code === 0) return { icon: '☀️', label: 'Clear sky' }
  if (code <= 2) return { icon: '🌤️', label: 'Mostly sunny' }
  if (code === 3) return { icon: '☁️', label: 'Overcast' }
  if ([45, 48].includes(code)) return { icon: '🌫️', label: 'Foggy' }
  if (code >= 51 && code <= 67) return { icon: '🌦️', label: 'Rainy' }
  if (code >= 71 && code <= 77) return { icon: '🌨️', label: 'Snowy' }
  if (code >= 80 && code <= 82) return { icon: '🌧️', label: 'Rain showers' }
  if (code >= 95) return { icon: '⛈️', label: 'Thunderstorm' }
  return { icon: '🌤️', label: 'Partly cloudy' }
}

const Weather = () => {
  const [city, setCity] = useState('San Francisco')
  const [search, setSearch] = useState('')
  const [weather, setWeather] = useState(null)
  const [location, setLocation] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const handleSearch = (event) => {
    event.preventDefault()
    if (search.trim()) setCity(search.trim())
  }

  useEffect(() => {
    let cancelled = false

    const fetchWeather = async () => {
      setLoading(true)
      setError('')
      try {
        const geoResponse = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=en&format=json`)
        if (!geoResponse.ok) throw new Error('Could not find that city')
        const geo = await geoResponse.json()
        if (!geo.results?.length) throw new Error('City not found')

        const place = geo.results[0]
        const forecastUrl = `https://api.open-meteo.com/v1/forecast?latitude=${place.latitude}&longitude=${place.longitude}&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m&hourly=temperature_2m,precipitation_probability,weather_code&daily=weather_code,temperature_2m_max,temperature_2m_min&temperature_unit=celsius&wind_speed_unit=kmh&timezone=auto&forecast_days=5`
        const forecastResponse = await fetch(forecastUrl)
        if (!forecastResponse.ok) throw new Error('Could not load weather data')
        const forecast = await forecastResponse.json()

        if (!cancelled) {
          setLocation(place)
          setWeather(forecast)
          setSearch('')
        }
      } catch (err) {
        if (!cancelled) setError(err.message)
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    fetchWeather()
    return () => { cancelled = true }
  }, [city])

  const current = weather?.current
  const today = weather?.daily
  const currentInfo = weatherInfo(current?.weather_code ?? 0)

  const hourly = weather?.hourly
    ? weather.hourly.time
        .map((time, index) => ({
          time,
          temperature: weather.hourly.temperature_2m[index],
          rain: weather.hourly.precipitation_probability[index],
          code: weather.hourly.weather_code[index],
        }))
        .filter((hour) => hour.time >= weather.current.time)
        .slice(0, 5)
    : []

  const days = today?.time?.map((date, index) => {
    const dayName = index === 0
      ? 'Today'
      : new Date(`${date}T12:00:00`).toLocaleDateString('en-US', { weekday: 'short' })
    return {
      name: dayName,
      ...weatherInfo(today.weather_code[index]),
      high: Math.round(today.temperature_2m_max[index]),
      low: Math.round(today.temperature_2m_min[index]),
    }
  }) ?? []

  const formatHour = (time) => {
    if (time === weather?.current.time) return 'Now'
    return new Date(`${time}:00`).toLocaleTimeString('en-US', { hour: 'numeric' })
  }

  const localTime = weather?.current.time
    ? new Date(`${weather.current.time}:00`).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
    : '—'

  const dateLabel = today?.time?.[0]
    ? new Date(`${today.time[0]}T12:00:00`).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })
    : 'Loading weather...'

  return (
    <main className="min-h-screen bg-slate-950 px-4 py-8 text-white sm:px-8">
      <div className="mx-auto max-w-6xl">
        <header className="mb-8 flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <a href="#weather" className="flex items-center gap-3 text-xl font-bold">
            <span className="grid h-10 w-10 place-items-center rounded-2xl bg-cyan-300/15 text-2xl text-cyan-300">☼</span>
            <span>Sky<span className="text-cyan-300">Cast</span></span>
          </a>
          <form onSubmit={handleSearch} className="flex w-full max-w-md gap-2 rounded-2xl border border-white/10 bg-white/6 p-2 focus-within:border-cyan-300/60">
            <input aria-label="Search city" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search for a city..." className="min-w-0 flex-1 bg-transparent px-3 text-sm outline-none placeholder:text-slate-500" />
            <button type="submit" className="rounded-xl bg-cyan-300 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-cyan-200">Search</button>
          </form>
        </header>

        {error && <p role="alert" className="mb-5 rounded-2xl border border-red-400/20 bg-red-400/10 p-4 text-sm text-red-200">{error}</p>}

        <section id="weather" className="grid gap-5 lg:grid-cols-[1.5fr_1fr]">
          <article className="overflow-hidden rounded-4xl border border-white/10 bg-linear-to-br from-indigo-500/30 via-slate-900 to-cyan-500/20 p-7 sm:p-10">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="mb-2 text-sm text-slate-300">⌖ {location ? `${location.name}${location.admin1 ? `, ${location.admin1}` : ''}${location.country ? `, ${location.country}` : ''}` : city}</p>
                <h1 className="text-3xl font-semibold tracking-tight">{loading ? 'Loading weather' : 'Good afternoon'}</h1>
                <p className="mt-2 text-slate-400">{dateLabel}</p>
              </div>
              <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-slate-300">Local time · {localTime}</span>
            </div>
            <div className="mt-8 flex flex-col items-center justify-between gap-6 sm:flex-row sm:px-8">
              <div className="text-center sm:text-left">
                <p className="text-8xl font-light tracking-tighter sm:text-9xl">{current ? Math.round(current.temperature_2m) : '—'}<span className="text-5xl text-cyan-200">°</span></p>
                <p className="mt-1 text-xl font-medium">{currentInfo.label}</p>
                <p className="mt-2 text-sm text-slate-400">Feels like {current ? Math.round(current.apparent_temperature) : '—'}° <span className="mx-2">·</span> H: {today ? Math.round(today.temperature_2m_max[0]) : '—'}° L: {today ? Math.round(today.temperature_2m_min[0]) : '—'}°</p>
              </div>
              <span role="img" aria-label={currentInfo.label} className="text-8xl drop-shadow-[0_0_30px_rgba(253,224,71,0.2)]">{currentInfo.icon}</span>
            </div>
            <div className="mt-8 grid grid-cols-3 gap-3 border-t border-white/10 pt-6 sm:gap-6">
              <div><p class="text-xs text-slate-400">🌬 Wind</p><p class="mt-2 font-semibold">{current ? Math.round(current.wind_speed_10m) : '—'} km/h</p></div>
              <div><p className="text-xs text-slate-400">💧 Humidity</p><p className="mt-2 font-semibold">{current ? `${current.relative_humidity_2m}%` : '—'}</p></div>
              <div><p className="text-xs text-slate-400">☂ Rain chance</p><p className="mt-2 font-semibold">{hourly[0]?.rain != null ? `${hourly[0].rain}%` : '—'}</p></div>
            </div>
          </article>

          <section className="rounded-4xl border border-white/10 bg-white/4 p-6 sm:p-8" aria-labelledby="hourly-title">
            <div className="mb-5 flex items-center justify-between">
              <h2 id="hourly-title" className="text-lg font-semibold">Today’s forecast</h2>
              <span className="text-sm text-slate-400">Hourly</span>
            </div>
            <div className="space-y-1">
              {hourly.map((hour, index) => {
                const info = weatherInfo(hour.code)
                return (
                  <div key={hour.time} className="grid grid-cols-4 items-center rounded-xl px-3 py-3 text-sm hover:bg-white/6">
                    <span className={index === 0 ? 'font-semibold text-cyan-200' : 'text-slate-300'}>{formatHour(hour.time)}</span>
                    <span className="text-xl">{info.icon}</span>
                    <span className="font-semibold">{Math.round(hour.temperature)}°</span>
                    <span className="text-right text-slate-400">{hour.rain ?? 0}% <span className="text-cyan-300">💧</span></span>
                  </div>
                )
              })}
            </div>
            <p className="mt-4 rounded-2xl bg-cyan-300/10 p-4 text-sm leading-relaxed text-cyan-100">{loading ? 'Fetching the latest forecast...' : currentInfo.label + ' conditions are shown for your selected location.'}</p>
          </section>
        </section>

        <section className="mt-5 rounded-4xl border border-white/10 bg-white/4 p-6 sm:p-8" aria-labelledby="week-title">
          <div className="mb-6">
            <h2 id="week-title" className="text-lg font-semibold">5-day forecast</h2>
            <p className="mt-1 text-sm text-slate-400">A look at the week ahead</p>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
            {days.map(({ name, icon, high, low }) => (
              <div key={name} className="flex items-center justify-between rounded-2xl bg-white/4 p-4 sm:flex-col sm:gap-3 sm:py-5">
                <span className="text-sm text-slate-300">{name}</span>
                <span role="img" aria-label="Weather" className="text-2xl">{icon}</span>
                <span className="text-sm font-semibold">{high}° <span className="ml-1 font-normal text-slate-500">{low}°</span></span>
              </div>
            ))}
          </div>
        </section>
        <footer className="py-7 text-center text-xs text-slate-500">Weather data provided by Open-Meteo.</footer>
      </div>
    </main>
  )
}

export default Weather