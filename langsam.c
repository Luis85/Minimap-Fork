// Protokolliert jedes fsync/fdatasync des Hauptthreads ab MELDEN_MS und verzögert es um VERZUG_MS, nicht unterbrechbar
// wie ein Warten auf die Platte (Signale bleiben so lange gesperrt).
#define _GNU_SOURCE
#include <dlfcn.h>
#include <errno.h>
#include <signal.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <sys/syscall.h>
#include <time.h>
#include <unistd.h>
#include <fcntl.h>
static double now(void){struct timespec t;clock_gettime(CLOCK_MONOTONIC,&t);return t.tv_sec*1e3+t.tv_nsec/1e6;}
static int run(const char*name,int fd){
  static int (*real[2])(int); int i=name[1]=='d';
  if(!real[i]) real[i]=dlsym(RTLD_NEXT,name);
  int haupt=syscall(SYS_gettid)==getpid();
  char path[512]="",link[64]; snprintf(link,64,"/proc/self/fd/%d",fd);
  ssize_t n=readlink(link,path,511); if(n>0) path[n]=0;
  int unser=strstr(path,".json")!=0;
  const char*v=getenv("VERZUG_MS"); double ms=v&&unser?atof(v):0;
  sigset_t all,old; sigfillset(&all); pthread_sigmask(SIG_BLOCK,&all,&old);
  double a=now(); int r=real[i](fd); int e=errno; double echt=now()-a;
  if(ms>0){struct timespec t={ms/1000,((long)ms%1000)*1000000L};nanosleep(&t,0);}
  double ganz=now()-a; pthread_sigmask(SIG_SETMASK,&old,0);
  const char*log=getenv("FSYNC_LOG");
  if(log&&unser){int f=open(log,O_WRONLY|O_APPEND|O_CREAT,0644);char b[700];char*base=strrchr(path,'/');
    int l=snprintf(b,700,"%.0f %s %s echt=%.1f ganz=%.1f %s\n",a,haupt?"HAUPT":"neben",name,echt,ganz,base?base+1:path);
    if(f>=0){if(write(f,b,l)){};close(f);}}
  errno=e; return r;}
int fsync(int fd){return run("fsync",fd);}
int fdatasync(int fd){return run("fdatasync",fd);}
