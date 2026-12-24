# Björnens röst: varje fras läses in för sig, så att orden kan tändas i takt.
# Röst: Piper "sv_SE nst medium", tränad av KBLab vid Kungliga biblioteket på Språkbankens NST-inspelningar (CC0).
#   pip install piper-tts numpy     (ffmpeg behövs också)
#   hämta voice-sv-se-nst-medium.tar.gz från github.com/rhasspy/piper/releases/tag/v0.0.2 och packa upp
#   python bjornrost.py <mapp med .onnx> ../bjorn-rost     skriver ljudfilerna och raderna till src/bjorn/ord.ts
import subprocess,wave,os,sys,tempfile
import numpy as np
from piper import PiperVoice
from piper.config import SynthesisConfig
MOD,UT=sys.argv[1:3]; TMP=os.path.join(tempfile.gettempdir(),'bjornrost.wav'); SR=22050; P=.86; GAP=.42
T={
'b_hej':['Hej! Jag är en brunbjörn.','Snart kommer vintern, och då ska jag sova.','Men först måste jag äta mig rund!'],
'b_bar':['Mm! Jag känner lukten av blåbär.'],
'b_hink':['På en enda dag kan jag äta lika mycket bär','som det får plats i sex stora hinkar!'],
'b_mums':['Mums! Blåbär är gott.'],
'b_tre':['Tre hinkar! Nu är jag halvvägs.'],
'b_fem':['Bara en hink kvar!'],
'b_res':['När jag reser mig ser jag bättre,','och nosen känner mer.'],
'b_myra':['En myrstack! Myror är bland det bästa jag vet.'],
'b_skygg':['Du ser mig nästan aldrig. Jag är skygg.','Men leta efter mina spår,','och rivmärken på träden!'],
'b_klia':['Åh, vad skönt!','Björnar gnider gärna ryggen mot träd.'],
'b_klart':['Sex hinkar! Nu är jag rund och mätt.','Titta, det snöar!','Kom, så går vi till mitt ide.'],
'b_ide':['Jag har grävt mitt ide under en gammal myrstack.','Här sover jag ända till våren.','Jag varken äter eller dricker på hela vintern.','God natt!'],
}
V=PiperVoice.load(MOD+'/sv-se-nst-medium.onnx'); os.makedirs(UT,exist_ok=True)
def syn(t,slow):
    with wave.open(TMP,'wb') as o: V.synthesize_wav(t,o,syn_config=SynthesisConfig(length_scale=slow,noise_scale=.60,noise_w_scale=.70))
    with wave.open(TMP) as f: a=np.frombuffer(f.readframes(f.getnframes()),np.int16).astype(np.float32)/32768
    e=np.convolve(np.abs(a),np.ones(220)/220,'same'); i=np.where(e>.012)[0]; a=a[max(0,i[0]-300):i[-1]+900]; n=600; a[-n:]*=np.linspace(1,0,n); return a
for k,fr in T.items():
    ut=[np.zeros(int(.03*SR*P),np.float32)]; tid=[]; t=.03
    for f in fr:
        a=syn(f,.92 if k!='b_ide' else 1.02); tid.append(round(t,2)); ut+= [a,np.zeros(int(GAP*SR*P),np.float32)]; t+=len(a)/SR/P+GAP
    x=np.concatenate(ut[:-1]); 
    with wave.open(TMP,'wb') as o: o.setnchannels(1);o.setsampwidth(2);o.setframerate(SR);o.writeframes((np.clip(x/np.abs(x).max()*.9,-1,1)*32767).astype(np.int16).tobytes())
    # långsammare band = djupare bröstkorg. Värme i basen, mindre väs, ett litet rum
    fx=f'asetrate={int(SR*P)},aresample=44100,highpass=f=60,equalizer=f=170:t=q:w=1:g=4,equalizer=f=2600:t=q:w=1.2:g=2,lowpass=f=8200,aecho=.9:.35:23|37:.10|.06,loudnorm=I=-22:TP=-2:LRA=7,alimiter=limit=.75'
    subprocess.run(['ffmpeg','-y','-v','error','-i',TMP,'-af',fx,'-ar','44100','-ac','1','-b:a','56k',f'{UT}/{k}.mp3'],check=True)
    d=float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',f'{UT}/{k}.mp3']))
    print(f"  {k}: [{d:.2f}, ["+', '.join(f"[{a}, '{s}']" for a,s in zip(tid,fr))+']],')
