# Für Cloud-Container (Ubuntu 24.04, root): `source pruefumgebung.sh`, danach laufen dieselben Tests wie in der CI.
# Holt Git 2.56.1 und OpenSSH von conda-forge nach /opt/minimap-pruef, rund 270 MB, etwa 15 Sekunden, nur beim ersten Mal.
# Das System-Git bleibt unberührt. Nur für Tests: Zum Pushen das System-Git nehmen (eigene Shell).
# `wie_nutzer <befehl>`: ohne die Sonderrechte von root, damit gesperrte Dateien auch gesperrt sind.
_ziel=/opt/minimap-pruef
if [ ! -x $_ziel/bin/git ]; then
  _tmp=$(mktemp -d) && (
    set -e
    cd "$_tmp"
    curl -fsSL -o mm.tar.bz2 https://conda.anaconda.org/conda-forge/linux-64/micromamba-2.10.0-1.tar.bz2
    tar -xjf mm.tar.bz2 bin/micromamba
    MAMBA_ROOT_PREFIX="$_tmp/root" ./bin/micromamba create -y -q -p $_ziel/umgebung -c conda-forge git=2.56.1 openssh
    mkdir -p $_ziel/bin
    # Nur diese Programme: curl, openssl und perl der Umgebung sollen die des Systems nicht verdecken.
    for _p in git ssh ssh-keygen ssh-agent ssh-add; do ln -sf $_ziel/umgebung/bin/$_p $_ziel/bin/$_p; done
  )
  rm -rf "$_tmp"
fi
export PATH=$_ziel/bin:$PATH
unset ${!GIT_CONFIG_@}
wie_nutzer() { setpriv --bounding-set=-dac_override,-dac_read_search --inh-caps=-dac_override,-dac_read_search "$@"; }
git --version
