require 'yaml'
Dir.chdir(File.expand_path('..', __dir__))
target = 'docs/referenz.md'
rows = []
keys = []
Dir['*/compose.yaml'].sort.each do |path|
  config = YAML.safe_load(File.read(path))
  keys.concat(File.read(path).scan(/\$\{(\w+)/).flatten)
  config.fetch('services').each do |name, service|
    source = service['image'] || "Build aus #{service.fetch('build')}"
    ports = service.fetch('ports', []).join(', ')
    rows << "| [#{name}](../#{path}) | `#{source}` | #{ports.empty? ? 'intern' : ports} |"
  end
end
routes = YAML.safe_load(File.read('traefik/dynamic/routes.yaml')).fetch('http')
limit = routes.fetch('middlewares').fetch('limit').fetch('rateLimit')
size = routes['middlewares']['small'].fetch('buffering').fetch('maxRequestBodyBytes')
body = <<~MD
  # Technische Referenz

  [Projektübersicht](../README.md) · [Installation](installation.md)

  Automatisch erstellt mit `ruby scripts/docs.rb`. Änderungen bitte in den Quelldateien vornehmen.

  ## Dienste

  | Dienst | Image oder lokaler Build | Veröffentlichte Ports (Host → Container) |
  | --- | --- | --- |
  #{rows.join("\n")}

  ## Einstellungen

  Die Compose-Projekte verwenden folgende Variablen aus der lokalen `.env`.

  #{keys.uniq.sort.map { |key| "- `#{key}`" }.join("\n")}

  ## Öffentlicher Webhook

  Die [Traefik-Regeln](../traefik/dynamic/routes.yaml) erlauben durchschnittlich #{limit.fetch('average')} Anfragen pro #{limit.fetch('period')} mit einer kurzfristigen Spitze von #{limit.fetch('burst')} Anfragen. Der Anfrageinhalt darf höchstens #{size} Byte umfassen.
MD
if ARGV == ['--check']
  abort 'Referenz veraltet. Bitte ruby scripts/docs.rb ausführen.' unless File.exist?(target) && File.read(target) == body
else
  File.write(target, body)
end
Dir['**/*.md'].each do |file|
  File.read(file).scan(/\]\(([^)#\s]+)/).flatten.each do |link|
    next if link.match?(%r{^https?://})
    abort "Defekter Link in #{file} → #{link}" unless File.exist?(File.join(File.dirname(file), link))
  end
end
